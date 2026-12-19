"""Config flow for SimpleX Chat."""

from __future__ import annotations

import asyncio
import logging
from typing import Any
from urllib.parse import urlparse

from aiohttp import ClientError
import voluptuous as vol

from homeassistant import config_entries
from homeassistant.config_entries import ConfigEntry, OptionsFlowWithReload
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers import config_validation as cv

from .frontend import DashboardInstallError, async_install_dashboard, available_dashboards
from .const import (
    CONF_AUTO_ACCEPT_FILES,
    CONF_AUTO_DISCOVER,
    CONF_MAX_STORAGE_MB,
    CONF_RECORDER_PORT,
    CONF_RETENTION_DAYS,
    CONF_INBOX_DIR,
    CONF_MIRROR_SERVICES,
    CONF_MIRROR_TARGETS,
    CONF_OUTBOX_DIR,
    CONF_TARGETS,
    CONF_WS_URL,
    DEFAULT_AUTO_ACCEPT_FILES,
    DEFAULT_AUTO_DISCOVER,
    DEFAULT_MAX_STORAGE_MB,
    DEFAULT_RECORDER_PORT,
    DEFAULT_RETENTION_DAYS,
    DEFAULT_INBOX_DIR,
    DEFAULT_OUTBOX_DIR,
    DEFAULT_WS_URL,
    DOMAIN,
    ERROR_ALIAS_EXISTS,
    ERROR_CANNOT_CONNECT,
    ERROR_INVITE_FAILED,
    ERROR_INVALID_LINK,
    ERROR_TIMEOUT,
    ERROR_WS_NOT_CONNECTED,
)
from .targets import registry_for
from .websocket_client import (
    SimplexWsClient,
    SimplexWsError,
    SimplexWsTimeoutError,
)

_LOGGER = logging.getLogger(__name__)

STEP_USER_SCHEMA = vol.Schema(
    {
        vol.Optional(CONF_WS_URL, default=DEFAULT_WS_URL): str,
    }
)


async def _validate_ws(hass: HomeAssistant, ws_url: str) -> None:
    client = SimplexWsClient(ws_url, hass.loop)
    try:
        await client.connect()
        # Optional: verify we can talk to the CLI
        await client.get_active_user()
    finally:
        await client.close()


def _looks_like_simplex_link(link: str) -> bool:
    """Return True when the string can be a SimpleX invitation/address.

    Deliberately tolerant: SimpleX links come in many shapes (``smp://…``,
    ``smp:…``, ``https://simplex.chat/i/#/…``, ``https://smp.simplex.im/#/…``,
    ``https://simplex.chat/g/#/…``) and relays can be self-hosted on a custom
    domain. Only strings that clearly cannot be a link are rejected, so a
    valid but unusual link is never refused — the CLI remains the real
    authority on the link.
    """
    candidate = (link or "").strip()
    if not candidate:
        return False
    lowered = candidate.lower()
    if lowered.startswith(("smp://", "smp:")):
        return True
    parsed = urlparse(candidate)
    host = (parsed.hostname or "").lower()
    if "simplex" in host:
        return True
    if parsed.scheme in ("http", "https"):
        return True
    return False


class ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle a config flow for SimpleX Chat."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            ws_url = user_input.get(CONF_WS_URL, DEFAULT_WS_URL).strip()
            try:
                await _validate_ws(self.hass, ws_url)
            except Exception:  # noqa: BLE001
                errors["base"] = ERROR_CANNOT_CONNECT
            else:
                await self.async_set_unique_id(ws_url)
                self._abort_if_unique_id_configured()
                return self.async_create_entry(
                    title="SimpleX Chat",
                    data={CONF_WS_URL: ws_url},
                )

        return self.async_show_form(
            step_id="user",
            data_schema=STEP_USER_SCHEMA,
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlowHandler:
        return OptionsFlowHandler()


class OptionsFlowHandler(OptionsFlowWithReload):
    """Handle options (add / remove contacts)."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return self.async_show_menu(
            step_id="init",
            menu_options=["contacts", "groups", "notifications", "install_dashboard", "settings"],
        )

    async def async_step_contacts(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Sub-menu: contacts (one-to-one chats)."""
        return self.async_show_menu(
            step_id="contacts",
            menu_options=["add_contact", "rename_contact", "remove_contact", "show_targets"],
        )

    async def async_step_groups(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Sub-menu: groups."""
        return self.async_show_menu(
            step_id="groups",
            menu_options=["add_group", "rename_group", "remove_group", "show_groups"],
        )

    async def async_step_notifications(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Choose the chats that also receive Home Assistant's own notifications."""
        registry = registry_for(self.hass, self.config_entry.entry_id)
        choices = {t.alias: t.name for t in registry.targets} if registry else {}
        if not choices:
            return self.async_abort(reason="no_targets")
        if user_input is not None:
            return self.async_create_entry(
                title="",
                data={
                    **self.config_entry.options,
                    CONF_MIRROR_TARGETS: list(user_input.get(CONF_MIRROR_TARGETS, [])),
                    CONF_MIRROR_SERVICES: bool(user_input.get(CONF_MIRROR_SERVICES, True)),
                },
            )
        current = [
            a for a in self.config_entry.options.get(CONF_MIRROR_TARGETS, []) if a in choices
        ]
        return self.async_show_form(
            step_id="notifications",
            data_schema=vol.Schema(
                {
                    vol.Optional(CONF_MIRROR_TARGETS, default=current): cv.multi_select(choices),
                    vol.Optional(
                        CONF_MIRROR_SERVICES,
                        default=self.config_entry.options.get(CONF_MIRROR_SERVICES, True),
                    ): bool,
                }
            ),
        )

    async def async_step_settings(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Edit integration-wide settings (outbox/inbox directories, file auto-accept)."""
        if user_input is not None:
            new_options = {
                **self.config_entry.options,
                CONF_OUTBOX_DIR: user_input[CONF_OUTBOX_DIR].strip() or DEFAULT_OUTBOX_DIR,
                CONF_INBOX_DIR: user_input[CONF_INBOX_DIR].strip() or DEFAULT_INBOX_DIR,
                CONF_AUTO_ACCEPT_FILES: user_input[CONF_AUTO_ACCEPT_FILES],
                CONF_AUTO_DISCOVER: user_input[CONF_AUTO_DISCOVER],
                CONF_RETENTION_DAYS: user_input[CONF_RETENTION_DAYS],
                CONF_MAX_STORAGE_MB: user_input[CONF_MAX_STORAGE_MB],
                CONF_RECORDER_PORT: user_input[CONF_RECORDER_PORT],
            }
            return self.async_create_entry(title="", data=new_options)

        current_outbox = self.config_entry.options.get(CONF_OUTBOX_DIR, DEFAULT_OUTBOX_DIR)
        current_inbox = self.config_entry.options.get(CONF_INBOX_DIR, DEFAULT_INBOX_DIR)
        current_auto_accept = self.config_entry.options.get(
            CONF_AUTO_ACCEPT_FILES, DEFAULT_AUTO_ACCEPT_FILES
        )
        current_auto_discover = self.config_entry.options.get(
            CONF_AUTO_DISCOVER, DEFAULT_AUTO_DISCOVER
        )
        current_retention = self.config_entry.options.get(CONF_RETENTION_DAYS, DEFAULT_RETENTION_DAYS)
        current_max_mb = self.config_entry.options.get(CONF_MAX_STORAGE_MB, DEFAULT_MAX_STORAGE_MB)
        current_recorder_port = self.config_entry.options.get(CONF_RECORDER_PORT, DEFAULT_RECORDER_PORT)
        return self.async_show_form(
            step_id="settings",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_OUTBOX_DIR, default=current_outbox): str,
                    vol.Required(CONF_INBOX_DIR, default=current_inbox): str,
                    vol.Required(CONF_AUTO_ACCEPT_FILES, default=current_auto_accept): bool,
                    vol.Required(CONF_AUTO_DISCOVER, default=current_auto_discover): bool,
                    vol.Required(CONF_RETENTION_DAYS, default=current_retention): vol.All(
                        vol.Coerce(int), vol.Range(min=0, max=3650)
                    ),
                    vol.Required(CONF_MAX_STORAGE_MB, default=current_max_mb): vol.All(
                        vol.Coerce(int), vol.Range(min=0, max=1000000)
                    ),
                    vol.Required(CONF_RECORDER_PORT, default=current_recorder_port): vol.All(
                        vol.Coerce(int), vol.Range(min=0, max=65535)
                    ),
                }
            ),
        )

    async def _add_step(
        self, step_id: str, user_input: dict[str, Any] | None
    ) -> FlowResult:
        """Shared by "add a contact" and "join a group" (same invitation links)."""
        errors: dict[str, str] = {}

        if user_input is not None:
            alias = user_input["alias"].strip()
            link = user_input["invite_link"].strip()

            if not alias:
                errors["alias"] = "required"
            elif not link:
                errors["invite_link"] = "required"
            else:
                # Soft check only — many valid relays use smp*.simplex.im /i#…
                if not _looks_like_simplex_link(link):
                    errors["base"] = ERROR_INVALID_LINK
                else:
                    current = dict(self.config_entry.options.get(CONF_TARGETS, {}))
                    if alias in current:
                        errors["alias"] = ERROR_ALIAS_EXISTS
                    else:
                        result = await self._accept_invite(alias, link)
                        if isinstance(result, str):
                            errors["base"] = result
                        else:
                            return result

        return self.async_show_form(
            step_id=step_id,
            data_schema=vol.Schema(
                {
                    vol.Required("alias"): str,
                    vol.Required("invite_link"): str,
                }
            ),
            errors=errors,
        )


    async def async_step_add_contact(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._add_step("add_contact", user_input)

    async def async_step_add_group(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._add_step("add_group", user_input)

    @staticmethod
    def _is_kind(data: dict[str, Any], kind: str) -> bool:
        return (data.get("type") == "group") == (kind == "group")

    async def _remove_step(
        self, step_id: str, kind: str, user_input: dict[str, Any] | None
    ) -> FlowResult:
        current = dict(self.config_entry.options.get(CONF_TARGETS, {}))
        choices = {
            alias: data.get("name", alias)
            for alias, data in current.items()
            if self._is_kind(data, kind)
        }
        if not choices:
            return self.async_abort(reason="no_targets")

        if user_input is not None:
            to_remove = user_input.get("alias")
            if to_remove in choices:
                del current[to_remove]
                return self.async_create_entry(
                    title="", data={**self.config_entry.options, CONF_TARGETS: current}
                )

        return self.async_show_form(
            step_id=step_id,
            data_schema=vol.Schema({vol.Required("alias"): vol.In(choices)}),
        )

    async def async_step_remove_contact(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._remove_step("remove_contact", "contact", user_input)

    async def async_step_remove_group(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._remove_step("remove_group", "group", user_input)
    async def _show_step(
        self, step_id: str, kind: str, user_input: dict[str, Any] | None
    ) -> FlowResult:
        """Show the configured chats and the auto-discovered ones."""
        fr = str(self.hass.config.language).lower().startswith("fr")
        current = self.config_entry.options.get(CONF_TARGETS, {})
        lines = [
            f"• **{data.get('name', alias)}** → `{data.get('chat_ref', '?')}` (alias `{alias}`)"
            for alias, data in current.items()
            if self._is_kind(data, kind)
        ]

        registry = registry_for(self.hass, self.config_entry.entry_id)
        discovered = [
            t for t in (registry.discovered if registry is not None else [])
            if self._is_kind({"type": t.type}, kind)
        ]
        if discovered:
            if lines:
                lines.append("")
            lines.append("**Découverts automatiquement :**" if fr else "**Auto-discovered:**")
            lines.extend(
                f"• {target.name} → `{target.chat_ref}` (alias `{target.alias}`)"
                for target in discovered
            )
            lines.append("")
            lines.append(
                "Un alias peut être modifié avec « Renommer »."
                if fr
                else "An alias can be changed with “Rename”."
            )

        if not lines:
            lines = [("*(aucun groupe pour l'instant)*" if kind == "group" else "*(aucun contact pour l'instant)*")
            if fr
            else ("*(no group yet)*" if kind == "group" else "*(no contact yet)*")]

        return self.async_show_form(
            step_id=step_id,
            data_schema=vol.Schema({}),
            description_placeholders={"targets": "\n".join(lines)},
        )

    async def async_step_show_targets(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._show_step("show_targets", "contact", user_input)

    async def async_step_show_groups(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._show_step("show_groups", "group", user_input)

    async def async_step_install_dashboard(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        """Install one of the bundled Lovelace dashboards."""
        names = available_dashboards()
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                result = await async_install_dashboard(
                    self.hass,
                    user_input["dashboard"],
                    user_input.get("url_path") or None,
                    user_input.get("overwrite", False),
                )
            except DashboardInstallError as err:
                errors["base"] = "dashboard_failed"
                _LOGGER.warning("Dashboard install failed: %s", err)
                placeholders = {"error": str(err)}
            else:
                return self.async_abort(
                    reason="dashboard_installed",
                    description_placeholders={
                        "url_path": result["url_path"],
                    },
                )
        else:
            placeholders = {"error": ""}
        return self.async_show_form(
            step_id="install_dashboard",
            data_schema=vol.Schema(
                {
                    vol.Required("dashboard", default=names[0] if names else ""): vol.In(names),
                    vol.Optional("url_path", default=""): str,
                    vol.Optional("overwrite", default=False): bool,
                }
            ),
            errors=errors,
            description_placeholders=placeholders,
        )

    async def _rename_step(
        self, step_id: str, kind: str, user_input: dict[str, Any] | None
    ) -> FlowResult:
        """Give a discovered contact/group a custom alias (persisted)."""
        registry = registry_for(self.hass, self.config_entry.entry_id)
        if registry is None:
            return self.async_abort(reason="not_loaded")

        options = {
            target.alias: f"{target.name} ({target.chat_ref})"
            for target in registry.targets
            if self._is_kind({"type": target.type}, kind)
        }
        if not options:
            return self.async_abort(reason="no_targets")

        errors: dict[str, str] = {}
        if user_input is not None:
            alias = user_input["alias"].strip()
            new_alias = user_input.get("new_alias", "").strip()
            target = registry.get(alias)
            if target is None:
                errors["alias"] = "unknown"
            elif not new_alias:
                errors["new_alias"] = "required"
            else:
                current = dict(self.config_entry.options.get(CONF_TARGETS, {}))
                if new_alias in current and new_alias != alias:
                    errors["new_alias"] = ERROR_ALIAS_EXISTS
                else:
                    current.pop(alias, None)
                    current[new_alias] = {
                        "chat_ref": target.chat_ref,
                        "name": target.name,
                        "type": target.type,
                    }
                    return self.async_create_entry(
                        title="", data={**self.config_entry.options, CONF_TARGETS: current}
                    )

        return self.async_show_form(
            step_id=step_id,
            data_schema=vol.Schema(
                {
                    vol.Required("alias", default=next(iter(options))): vol.In(options),
                    vol.Required("new_alias"): str,
                }
            ),
            errors=errors,
        )

    async def async_step_rename_contact(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._rename_step("rename_contact", "contact", user_input)

    async def async_step_rename_group(
        self, user_input: dict[str, Any] | None = None
    ) -> FlowResult:
        return await self._rename_step("rename_group", "group", user_input)

    # ------------------------------------------------------------------

    async def _accept_invite(self, alias: str, link: str) -> FlowResult | str:
        """Try to accept the invite. Returns a FlowResult on success or an error key."""
        client: SimplexWsClient | None = None
        temporary = False

        domain_data = self.hass.data.get(DOMAIN, {}).get(self.config_entry.entry_id)
        if domain_data and (c := domain_data.get("client")):
            client = c
        else:
            ws_url = self.config_entry.data.get(CONF_WS_URL, DEFAULT_WS_URL)
            client = SimplexWsClient(ws_url, self.hass.loop)
            temporary = True
            try:
                await client.connect()
            except (ClientError, asyncio.TimeoutError, OSError):
                return ERROR_WS_NOT_CONNECTED

        try:
            resp = await client.accept_invite_link(link, timeout=60.0)
            chat_ref = resp.get("chat_ref")
            if not chat_ref:
                return ERROR_INVITE_FAILED

            current = dict(self.config_entry.options.get(CONF_TARGETS, {}))
            current[alias] = {
                "chat_ref": chat_ref,
                "name": alias,
                "type": resp.get("type", "contact"),
            }
            return self.async_create_entry(
                title="", data={**self.config_entry.options, CONF_TARGETS: current}
            )
        except SimplexWsTimeoutError as err:
            _LOGGER.warning("Invite timeout: %s payload=%s", err, getattr(err, "payload", None))
            return ERROR_TIMEOUT
        except SimplexWsError as err:
            reason = (err.reason or "")
            message = (err.message or "")
            combined = f"{reason} {message}".lower()
            _LOGGER.warning(
                "Invite failed: reason=%s message=%s payload=%s",
                reason,
                message,
                getattr(err, "payload", None),
            )
            # Only map clearly expired/revoked — never label a CLI/network failure as "invalid link"
            if any(k in combined for k in ("expired", "revoked")):
                return "invite_expired"
            return ERROR_INVITE_FAILED
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Unexpected error accepting invite")
            return "unknown"
        finally:
            if temporary and client is not None:
                await client.close()