package com.spacetoscale.creatorteam.ui

import com.spacetoscale.creatorteam.data.remote.ApiException
import com.spacetoscale.creatorteam.data.remote.userMessage
import com.spacetoscale.creatorteam.data.repo.AiRefusedException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** A message for the snackbar. [setup] adds a button that opens Settings. */
data class UiMessage(val text: String, val setup: Boolean = false, val youtubeWrite: Boolean = false)

/**
 * Runs actions (AI requests, uploads, generation) in the app's scope so they
 * keep going when you leave a screen. Screens show a spinner for any key that
 * is still running, and failures arrive as a clear message.
 */
class WorkRunner(private val scope: CoroutineScope) {
    private val _running = MutableStateFlow<Map<String, String>>(emptyMap())
    val running: StateFlow<Map<String, String>> = _running.asStateFlow()
    private val _messages = MutableSharedFlow<UiMessage>(extraBufferCapacity = 16)
    val messages: SharedFlow<UiMessage> = _messages.asSharedFlow()

    /** Results of one-off AI tools, kept here so they survive leaving the screen. */
    private val _results = MutableStateFlow<Map<String, String>>(emptyMap())
    val results: StateFlow<Map<String, String>> = _results.asStateFlow()
    fun putResult(key: String, value: String) = _results.update { it + (key to value) }
    fun clearResult(key: String) = _results.update { it - key }

    fun isRunning(key: String) = _running.value.containsKey(key)

    fun emit(message: UiMessage) { _messages.tryEmit(message) }

    fun message(text: String) { _messages.tryEmit(UiMessage(text)) }

    fun report(e: Throwable) { _messages.tryEmit(describe(e)) }

    /**
     * Starts [block] unless the same [key] is already running.
     * [onSuccess] gets the result on the main thread.
     */
    fun <T> launch(
        key: String,
        label: String = "Working…",
        success: String? = null,
        onError: ((Throwable) -> Unit)? = null,
        onSuccess: (T) -> Unit = {},
        block: suspend () -> T,
    ): Boolean {
        if (_running.value.containsKey(key)) return false
        _running.update { it + (key to label) }
        scope.launch {
            try {
                val result = block()
                success?.let { message(it) }
                runCatching { onSuccess(result) }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Throwable) {
                if (onError != null) onError(e)
                report(e)
            } finally {
                _running.update { it - key }
            }
        }
        return true
    }

    companion object {
        fun describe(e: Throwable): UiMessage = when (e) {
            is ApiException.NoBackend, is ApiException.NotSignedIn -> UiMessage(e.userMessage, setup = true)
            is ApiException.Http -> UiMessage(e.userMessage, setup = e.needsConfiguration || e.youtubeNotConnected, youtubeWrite = e.youtubePermissionNeeded)
            is AiRefusedException -> UiMessage(e.userMessage)
            else -> UiMessage(e.userMessage)
        }
    }
}
