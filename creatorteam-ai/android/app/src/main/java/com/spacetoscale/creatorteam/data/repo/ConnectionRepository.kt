package com.spacetoscale.creatorteam.data.repo

import android.os.Build
import com.spacetoscale.creatorteam.data.remote.ApiException
import com.spacetoscale.creatorteam.data.remote.BackendClient
import com.spacetoscale.creatorteam.data.remote.ModelsResponse
import com.spacetoscale.creatorteam.data.remote.SessionsResponse
import com.spacetoscale.creatorteam.data.remote.StatusResponse
import com.spacetoscale.creatorteam.data.remote.UsageResponse
import com.spacetoscale.creatorteam.data.settings.SettingsStore
import com.spacetoscale.creatorteam.data.settings.TokenProvider
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

/** What the app currently knows about its backend and connected services. */
data class ConnectionState(
    val backendUrl: String = "",
    val signedIn: Boolean = false,
    val checking: Boolean = false,
    val status: StatusResponse? = null,
    val error: String? = null,
) {
    val reachable get() = status != null
    val chatGptReady get() = status?.services?.openai?.configured == true
    val claudeReady get() = status?.services?.anthropic?.configured == true
    val elevenLabsReady get() = status?.services?.elevenlabs?.configured == true
    val veoReady get() = status?.services?.veo?.configured == true
    val youtubeOauthReady get() = status?.services?.youtube?.oauthConfigured == true
    val youtubeConnected get() = status?.services?.youtube?.connected == true
    val youtubeWrite get() = status?.services?.youtube?.writeAccess == true
}

class ConnectionRepository(
    private val api: BackendClient,
    private val tokens: TokenProvider,
    private val settings: SettingsStore,
) {
    private val _state = MutableStateFlow(ConnectionState())
    val state: StateFlow<ConnectionState> = _state.asStateFlow()

    suspend fun refresh() {
        val s = settings.current()
        val signedIn = tokens.token() != null
        _state.update { it.copy(backendUrl = s.backendUrl, signedIn = signedIn, checking = signedIn && s.backendUrl.isNotBlank()) }
        if (s.backendUrl.isBlank() || !signedIn) {
            _state.update { it.copy(status = null, checking = false, error = null) }
            return
        }
        try {
            val status = api.status()
            _state.update { it.copy(status = status, checking = false, error = null) }
        } catch (e: ApiException.Http) {
            if (e.unauthorized) {
                tokens.setToken(null)
                _state.update { it.copy(signedIn = false, status = null, checking = false, error = "This phone was signed out of the backend. Sign in again.") }
            } else {
                _state.update { it.copy(checking = false, error = e.message) }
            }
        } catch (e: Exception) {
            _state.update { it.copy(checking = false, error = e.message) }
        }
    }

    /** Checks the address answers like a CreatorTeam AI backend. */
    suspend fun testUrl(url: String): String {
        val h = api.health(url)
        if (!h.ok) throw ApiException.BadUrl("That address answered, but it isn't a CreatorTeam AI backend.")
        return "${h.name} ${h.version}"
    }

    suspend fun signIn(url: String, accessCode: String) {
        val normalised = BackendClient.validateBaseUrl(url).toString().trimEnd('/')
        val device = "${Build.MANUFACTURER.replaceFirstChar { it.uppercase() }} ${Build.MODEL}".trim()
        val res = api.login(normalised, accessCode, device)
        tokens.setToken(res.token)
        settings.setBackend(normalised, res.deviceName)
        refresh()
    }

    suspend fun signOut() {
        runCatching { api.logout() }
        tokens.setToken(null)
        val s = settings.current()
        settings.setBackend(s.backendUrl, "")
        refresh()
    }

    suspend fun sessions(): SessionsResponse = api.sessions()
    suspend fun revoke(id: String) = api.revokeSession(id)
    suspend fun usage(days: Int): UsageResponse = api.usage(days)
    suspend fun models(refresh: Boolean): ModelsResponse = api.models(refresh)
}
