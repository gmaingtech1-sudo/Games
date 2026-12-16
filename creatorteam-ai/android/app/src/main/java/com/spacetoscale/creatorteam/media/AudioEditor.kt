package com.spacetoscale.creatorteam.media

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.nio.ByteOrder
import kotlin.math.abs
import kotlin.math.log10
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

/** Settings for a simple edit of one audio file. */
data class AudioEdit(
    val trimStartMs: Long = 0,
    val trimEndMs: Long? = null,
    val gainDb: Float = 0f,
    val fadeInMs: Long = 0,
    val fadeOutMs: Long = 0,
    val normalise: Boolean = false,
)

/** Settings for laying a narration over a music bed. */
data class MixSettings(
    val musicDb: Float = -18f,
    val loopMusic: Boolean = true,
    val musicLeadInMs: Long = 1500,
    val tailMs: Long = 2500,
    val musicFadeOutMs: Long = 2500,
    val duckMusic: Boolean = true,
)

/**
 * On-device audio editing. Decodes MP3/M4A/WAV with Android's own codecs,
 * edits 16-bit PCM in memory and writes WAV files that any video editor can use.
 */
object AudioEditor {
    const val MIX_RATE = 44100
    private const val MAX_MINUTES = 40

    suspend fun decode(file: File): Pcm = withContext(Dispatchers.Default) {
        WavIO.read(file)?.let { return@withContext it }
        val extractor = MediaExtractor()
        extractor.setDataSource(file.absolutePath)
        try {
            val track = (0 until extractor.trackCount).firstOrNull {
                extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
            } ?: error("That file has no audio track.")
            extractor.selectTrack(track)
            val format = extractor.getTrackFormat(track)
            val mime = format.getString(MediaFormat.KEY_MIME)!!
            var rate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
            var channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
            val codec = MediaCodec.createDecoderByType(mime)
            codec.configure(format, null, null, 0)
            codec.start()
            val out = ShortArrayBuilder()
            val info = MediaCodec.BufferInfo()
            var inputDone = false
            var outputDone = false
            var pcmFloat = false
            val limit = MIX_RATE.toLong() * 2 * 60 * MAX_MINUTES
            try {
                while (!outputDone) {
                    if (!inputDone) {
                        val inIndex = codec.dequeueInputBuffer(10_000)
                        if (inIndex >= 0) {
                            val buf = codec.getInputBuffer(inIndex)!!
                            val size = extractor.readSampleData(buf, 0)
                            if (size < 0) {
                                codec.queueInputBuffer(inIndex, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
                                inputDone = true
                            } else {
                                codec.queueInputBuffer(inIndex, 0, size, extractor.sampleTime, 0)
                                extractor.advance()
                            }
                        }
                    }
                    val outIndex = codec.dequeueOutputBuffer(info, 10_000)
                    when {
                        outIndex == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> {
                            val f = codec.outputFormat
                            rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE)
                            channels = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
                            if (f.containsKey(MediaFormat.KEY_PCM_ENCODING)) {
                                pcmFloat = f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT
                            }
                        }
                        outIndex >= 0 -> {
                            val buf = codec.getOutputBuffer(outIndex)!!
                            buf.position(info.offset); buf.limit(info.offset + info.size)
                            buf.order(ByteOrder.nativeOrder())
                            if (pcmFloat) {
                                val fb = buf.asFloatBuffer()
                                while (fb.hasRemaining()) out.add((fb.get().coerceIn(-1f, 1f) * 32767f).toInt().toShort())
                            } else {
                                val sb = buf.asShortBuffer()
                                while (sb.hasRemaining()) out.add(sb.get())
                            }
                            codec.releaseOutputBuffer(outIndex, false)
                            if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) outputDone = true
                            if (out.size > limit) error("Audio longer than $MAX_MINUTES minutes isn't supported in the editor.")
                        }
                    }
                }
            } finally {
                codec.stop(); codec.release()
            }
            Pcm(rate, channels, out.toArray())
        } finally {
            extractor.release()
        }
    }

    /** Converts to [rate] Hz stereo so different files can be mixed. */
    fun normaliseFormat(pcm: Pcm, rate: Int = MIX_RATE, channels: Int = 2): Pcm {
        var p = pcm
        if (p.channels != channels) {
            val frames = p.frames
            val out = ShortArray(frames * channels)
            for (f in 0 until frames) {
                val mono = if (p.channels == 1) p.samples[f].toInt() else (0 until p.channels).sumOf { p.samples[f * p.channels + it].toInt() } / p.channels
                if (channels == 1) out[f] = mono.toShort()
                else for (ch in 0 until channels) out[f * channels + ch] = if (p.channels == 1) mono.toShort() else p.samples[f * p.channels + min(ch, p.channels - 1)]
            }
            p = Pcm(p.sampleRate, channels, out)
        }
        if (p.sampleRate != rate) {
            val ratio = p.sampleRate.toDouble() / rate
            val outFrames = (p.frames / ratio).toInt()
            val out = ShortArray(outFrames * channels)
            for (f in 0 until outFrames) {
                val pos = f * ratio
                val i = pos.toInt()
                val frac = pos - i
                val j = min(i + 1, p.frames - 1)
                for (ch in 0 until channels) {
                    val a = p.samples[i * channels + ch]
                    val b = p.samples[j * channels + ch]
                    out[f * channels + ch] = (a + (b - a) * frac).roundToInt().toShort()
                }
            }
            p = Pcm(rate, channels, out)
        }
        return p
    }

    fun peakDb(pcm: Pcm): Float {
        val peak = pcm.samples.maxOfOrNull { abs(it.toInt()) } ?: 0
        return if (peak == 0) -96f else (20 * log10(peak / 32767.0)).toFloat()
    }

    fun apply(pcm: Pcm, edit: AudioEdit): Pcm {
        val ch = pcm.channels
        val startF = (edit.trimStartMs * pcm.sampleRate / 1000).toInt().coerceIn(0, pcm.frames)
        val endF = ((edit.trimEndMs ?: pcm.durationMs) * pcm.sampleRate / 1000).toInt().coerceIn(startF, pcm.frames)
        val frames = endF - startF
        val out = FloatArray(frames * ch)
        val gain = 10f.pow(edit.gainDb / 20f)
        val fadeIn = (edit.fadeInMs * pcm.sampleRate / 1000).toInt()
        val fadeOut = (edit.fadeOutMs * pcm.sampleRate / 1000).toInt()
        for (f in 0 until frames) {
            var g = gain
            if (fadeIn > 0 && f < fadeIn) g *= f.toFloat() / fadeIn
            if (fadeOut > 0 && f >= frames - fadeOut) g *= (frames - f).toFloat() / fadeOut
            for (c in 0 until ch) out[f * ch + c] = pcm.samples[(startF + f) * ch + c] * g
        }
        if (edit.normalise) normaliseInPlace(out, -1f)
        return Pcm(pcm.sampleRate, ch, toShorts(out))
    }

    /** Lays narration over music, with optional looping, lead-in, fade-out and ducking. */
    fun mix(narration: Pcm, music: Pcm, s: MixSettings): Pcm {
        val n = normaliseFormat(narration)
        val m = normaliseFormat(music)
        val rate = MIX_RATE
        val lead = (s.musicLeadInMs * rate / 1000).toInt()
        val tail = (s.tailMs * rate / 1000).toInt()
        val total = lead + n.frames + tail
        val out = FloatArray(total * 2)
        val musicGain = 10f.pow(s.musicDb / 20f)
        // Envelope of the narration (50 ms windows) used for ducking.
        val win = rate / 20
        val env = FloatArray(n.frames / win + 2)
        for (i in env.indices) {
            var peak = 0
            val from = i * win; val to = min(n.frames, from + win)
            for (f in from until to) peak = maxOf(peak, abs(n.samples[f * 2].toInt()), abs(n.samples[f * 2 + 1].toInt()))
            env[i] = peak / 32767f
        }
        val fadeOut = (s.musicFadeOutMs * rate / 1000).toInt()
        var duck = 1f
        for (f in 0 until total) {
            val nf = f - lead
            val musicFrame = if (s.loopMusic && m.frames > 0) f % m.frames else f
            var mg = musicGain
            // Ducking: dip quickly (~25 ms) when speech starts, recover slowly (~400 ms) so music doesn't pump between words.
            if (s.duckMusic && nf in 0 until n.frames) {
                val target = if (env[nf / win] > 0.05f) 0.45f else 1f
                duck += (target - duck) * (if (target < duck) 0.0009f else 0.000057f)
            } else {
                duck += (1f - duck) * 0.000057f
            }
            mg *= duck
            if (fadeOut > 0 && f >= total - fadeOut) mg *= (total - f).toFloat() / fadeOut
            for (c in 0 until 2) {
                var v = 0f
                if (musicFrame < m.frames) v += m.samples[musicFrame * 2 + c] * mg
                if (nf in 0 until n.frames) v += n.samples[nf * 2 + c]
                out[f * 2 + c] = v
            }
        }
        // Prevent clipping without changing the balance.
        val peak = out.maxOfOrNull { abs(it) } ?: 0f
        if (peak > 32000f) { val k = 32000f / peak; for (i in out.indices) out[i] *= k }
        return Pcm(rate, 2, toShorts(out))
    }

    /** Joins clips end to end with an optional gap. */
    fun concat(parts: List<Pcm>, gapMs: Long = 0): Pcm {
        require(parts.isNotEmpty())
        val first = parts.first()
        val norm = parts.map { if (it.sampleRate == first.sampleRate && it.channels == first.channels) it else normaliseFormat(it, first.sampleRate, first.channels) }
        val gap = (gapMs * first.sampleRate / 1000).toInt() * first.channels
        val total = norm.sumOf { it.samples.size } + gap * (norm.size - 1)
        val out = ShortArray(total)
        var pos = 0
        norm.forEachIndexed { i, p ->
            p.samples.copyInto(out, pos); pos += p.samples.size
            if (i < norm.lastIndex) pos += gap
        }
        return Pcm(first.sampleRate, first.channels, out)
    }

    private fun normaliseInPlace(buf: FloatArray, targetDb: Float) {
        val peak = buf.maxOfOrNull { abs(it) } ?: return
        if (peak <= 0f) return
        val k = 32767f * 10f.pow(targetDb / 20f) / peak
        for (i in buf.indices) buf[i] *= k
    }

    private fun toShorts(buf: FloatArray) = ShortArray(buf.size) { buf[it].roundToInt().coerceIn(-32768, 32767).toShort() }

    private class ShortArrayBuilder {
        private var data = ShortArray(1 shl 16)
        var size = 0; private set
        fun add(v: Short) {
            if (size == data.size) data = data.copyOf(data.size * 2)
            data[size++] = v
        }
        fun toArray(): ShortArray = data.copyOf(size)
    }
}
