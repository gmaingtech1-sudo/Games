package com.spacetoscale.creatorteam.media

import android.media.MediaPlayer
import android.os.Handler
import android.os.Looper
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class PlayerState(val path: String? = null, val playing: Boolean = false, val positionMs: Int = 0, val durationMs: Int = 0, val error: String? = null, val loading: Boolean = false)

/** One shared player so only one clip plays at a time. */
class AudioPlayer {
    private val _state = MutableStateFlow(PlayerState())
    val state: StateFlow<PlayerState> = _state.asStateFlow()
    private var player: MediaPlayer? = null
    private val handler = Handler(Looper.getMainLooper())
    private val tick = object : Runnable {
        override fun run() {
            val p = player ?: return
            runCatching { _state.value = _state.value.copy(positionMs = p.currentPosition) }
            if (_state.value.playing) handler.postDelayed(this, 200)
        }
    }

    fun toggle(path: String) {
        val current = _state.value
        if (current.path == path && player != null) {
            if (current.playing) pause() else resume()
            return
        }
        play(path)
    }

    fun play(path: String) {
        release()
        try {
            val p = MediaPlayer()
            player = p
            _state.value = PlayerState(path = path, loading = true)
            p.setDataSource(path)
            p.setOnPreparedListener { mp ->
                if (player !== mp) return@setOnPreparedListener
                mp.start()
                _state.value = PlayerState(path = path, playing = true, durationMs = mp.duration)
                handler.post(tick)
            }
            p.setOnErrorListener { mp, _, _ ->
                if (player === mp) {
                    handler.removeCallbacks(tick)
                    mp.release()
                    player = null
                    _state.value = PlayerState(path = path, error = "Couldn't play this file.")
                }
                true
            }
            p.setOnCompletionListener { _state.value = _state.value.copy(playing = false, positionMs = 0); handler.removeCallbacks(tick) }
            // Prepared off the main thread so streamed previews never freeze the screen.
            p.prepareAsync()
        } catch (e: Exception) {
            player?.release()
            player = null
            _state.value = PlayerState(path = path, error = "Couldn't play this file (${e.message ?: "unsupported format"}).")
        }
    }

    fun pause() {
        if (_state.value.loading) { release(); return }
        player?.pause()
        _state.value = _state.value.copy(playing = false)
        handler.removeCallbacks(tick)
    }

    fun resume() {
        if (_state.value.loading) return
        player?.start()
        _state.value = _state.value.copy(playing = true)
        handler.post(tick)
    }

    fun seek(ms: Int) {
        player?.seekTo(ms)
        _state.value = _state.value.copy(positionMs = ms)
    }

    fun release() {
        handler.removeCallbacks(tick)
        player?.release()
        player = null
        _state.value = PlayerState()
    }
}
