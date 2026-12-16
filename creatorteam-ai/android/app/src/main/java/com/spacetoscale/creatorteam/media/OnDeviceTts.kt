package com.spacetoscale.creatorteam.media

import android.content.Context
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import com.spacetoscale.creatorteam.data.repo.MediaRepository
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withTimeout
import java.io.File
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

data class DeviceVoice(val name: String, val label: String, val locale: Locale, val needsNetwork: Boolean, val quality: Int)

data class DeviceTtsState(
    val ready: Boolean = false,
    val error: String? = null,
    val engine: String? = null,
    val voices: List<DeviceVoice> = emptyList(),
)

/**
 * Free narration using the phone's own text-to-speech engine (Google Speech
 * Services on most phones). Good for drafts; quality depends on the engine.
 */
class OnDeviceTts(private val context: Context) {
    private val _state = MutableStateFlow(DeviceTtsState())
    val state: StateFlow<DeviceTtsState> = _state.asStateFlow()
    private var tts: TextToSpeech? = null
    private val pending = ConcurrentHashMap<String, CompletableDeferred<Boolean>>()

    fun start() {
        if (tts != null) return
        tts = TextToSpeech(context) { status ->
            if (status != TextToSpeech.SUCCESS) {
                _state.value = DeviceTtsState(error = "This phone's text-to-speech engine didn't start. Install or enable Speech Services by Google in Android settings.")
                return@TextToSpeech
            }
            val engine = tts ?: return@TextToSpeech
            engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String) {}
                override fun onDone(utteranceId: String) { pending.remove(utteranceId)?.complete(true) }
                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String) { pending.remove(utteranceId)?.complete(false) }
                override fun onError(utteranceId: String, errorCode: Int) { pending.remove(utteranceId)?.complete(false) }
            })
            val voices = runCatching { engine.voices.orEmpty() }.getOrDefault(emptySet())
                .filter { it.locale.language == "en" && it.locale.country == "GB" && !it.features.orEmpty().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) }
                .sortedWith(compareBy<Voice> { it.isNetworkConnectionRequired }.thenByDescending { it.quality }.thenBy { it.name })
                .mapIndexed { i, v ->
                    DeviceVoice(v.name, "British voice ${i + 1}" + if (v.isNetworkConnectionRequired) " (online)" else "", v.locale, v.isNetworkConnectionRequired, v.quality)
                }
            _state.value = DeviceTtsState(
                ready = true,
                engine = engine.defaultEngine,
                voices = voices,
                error = if (voices.isEmpty()) "No British English voices are installed. In Android settings › Text-to-speech, install English (United Kingdom) voice data." else null,
            )
        }
    }

    private fun configure(voiceName: String?, rate: Float, pitch: Float) {
        val engine = tts ?: error("Text-to-speech isn't ready yet.")
        val voice = voiceName?.let { n -> engine.voices?.firstOrNull { it.name == n } }
        if (voice != null) engine.voice = voice else engine.language = Locale.UK
        engine.setSpeechRate(rate)
        engine.setPitch(pitch)
    }

    fun preview(text: String, voiceName: String?, rate: Float, pitch: Float) {
        configure(voiceName, rate, pitch)
        tts?.speak(text.take(400), TextToSpeech.QUEUE_FLUSH, null, "preview")
    }

    fun stop() { tts?.stop() }

    /** Writes the narration to a WAV file. Long text is synthesised in parts and joined. */
    suspend fun synthesize(text: String, voiceName: String?, rate: Float, pitch: Float, out: File, onProgress: (Int, Int) -> Unit = { _, _ -> }) {
        val engine = tts ?: error("Text-to-speech isn't ready yet.")
        configure(voiceName, rate, pitch)
        val max = (TextToSpeech.getMaxSpeechInputLength() - 100).coerceAtLeast(500)
        val chunks = MediaRepository.chunkText(text, max)
        require(chunks.isNotEmpty()) { "There's no text to read." }
        val parts = mutableListOf<Pcm>()
        val tmpDir = File(context.cacheDir, "tts").apply { mkdirs() }
        try {
            for ((i, chunk) in chunks.withIndex()) {
                onProgress(i, chunks.size)
                val id = UUID.randomUUID().toString()
                val tmp = File(tmpDir, "$id.wav")
                val done = CompletableDeferred<Boolean>()
                pending[id] = done
                val result = engine.synthesizeToFile(chunk, Bundle(), tmp, id)
                if (result != TextToSpeech.SUCCESS) { pending.remove(id); error("The phone's speech engine refused the text.") }
                val ok = withTimeout(180_000) { done.await() }
                if (!ok) error("The phone's speech engine failed on part ${i + 1}.")
                parts += WavIO.read(tmp) ?: AudioEditor.decode(tmp)
                tmp.delete()
            }
            onProgress(chunks.size, chunks.size)
            WavIO.write(out, AudioEditor.concat(parts, gapMs = 250))
        } finally {
            tmpDir.listFiles()?.forEach { it.delete() }
        }
    }

    fun shutdown() {
        tts?.shutdown(); tts = null
        _state.value = DeviceTtsState()
    }
}
