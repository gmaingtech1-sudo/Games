package com.spacetoscale.creatorteam.media

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin
import kotlin.random.Random

/**
 * Free background beds made on the phone: slowly evolving drones and pads
 * built from sine waves and filtered noise. They are simple, royalty-free
 * and need no account; for richer music use ElevenLabs Music.
 */
object AmbientGenerator {
    enum class Preset(val label: String, val description: String) {
        DEEP_SPACE("Deep space drone", "Low, dark drone with slow movement. Good under serious narration."),
        NEBULA("Nebula pad", "Warm, wide chord that slowly shimmers."),
        PULSAR("Pulsar pulse", "Soft rhythmic pulse for tension and countdowns."),
        STARFIELD("Starfield", "Airy high pad with twinkling tones."),
    }

    fun generate(preset: Preset, seconds: Int, seed: Int = 1, rate: Int = 44100): Pcm {
        val frames = seconds.coerceIn(5, 600) * rate
        val out = ShortArray(frames * 2)
        val r = Random(seed)
        val (freqs, brightness) = when (preset) {
            Preset.DEEP_SPACE -> floatArrayOf(55f, 82.4f, 110f, 164.8f) to 0.15f
            Preset.NEBULA -> floatArrayOf(130.8f, 196f, 261.6f, 329.6f, 392f) to 0.35f
            Preset.PULSAR -> floatArrayOf(73.4f, 110f, 146.8f, 220f) to 0.25f
            Preset.STARFIELD -> floatArrayOf(261.6f, 392f, 523.3f, 659.3f, 784f) to 0.5f
        }
        val detune = FloatArray(freqs.size) { 1f + (r.nextFloat() - 0.5f) * 0.006f }
        val lfoRate = FloatArray(freqs.size) { 0.03f + r.nextFloat() * 0.08f }
        val lfoPhase = FloatArray(freqs.size) { r.nextFloat() * 2 * PI.toFloat() }
        val phases = DoubleArray(freqs.size * 2)
        var noiseL = 0f; var noiseR = 0f
        val twinkles = if (preset == Preset.STARFIELD) List(seconds * 2) { r.nextInt(frames) to (1046.5f * (1 + r.nextInt(3) * 0.5f)) } else emptyList()
        val fade = rate * 3
        for (f in 0 until frames) {
            val t = f.toFloat() / rate
            var l = 0f; var rr = 0f
            for (i in freqs.indices) {
                val amp = (0.55f + 0.45f * sin(2 * PI.toFloat() * lfoRate[i] * t + lfoPhase[i])) / freqs.size
                phases[i * 2] += 2 * PI * freqs[i] / rate
                phases[i * 2 + 1] += 2 * PI * freqs[i] * detune[i] / rate
                val a = sin(phases[i * 2]).toFloat()
                val b = sin(phases[i * 2 + 1]).toFloat()
                val h = sin(phases[i * 2] * 2).toFloat() * brightness
                l += (a + h * 0.5f) * amp
                rr += (b + h * 0.5f) * amp
            }
            // Gentle low-passed noise for "air".
            noiseL += (r.nextFloat() * 2 - 1 - noiseL) * 0.02f
            noiseR += (r.nextFloat() * 2 - 1 - noiseR) * 0.02f
            l += noiseL * 0.12f; rr += noiseR * 0.12f
            if (preset == Preset.PULSAR) {
                val beat = (t * 1.25f) % 1f
                val env = if (beat < 0.5f) sin(PI.toFloat() * beat / 0.5f) else 0f
                val k = 0.55f + 0.45f * env
                l *= k; rr *= k
            }
            for ((start, freq) in twinkles) {
                val d = f - start
                if (d in 0 until rate) {
                    val e = (1f - d.toFloat() / rate).let { it * it }
                    val s = sin(2 * PI.toFloat() * freq * d / rate) * e * 0.12f
                    l += s; rr += s * 0.7f
                }
            }
            var g = 0.5f
            if (f < fade) g *= f.toFloat() / fade
            if (f > frames - fade) g *= (frames - f).toFloat() / fade
            out[f * 2] = (l * g * 32767f).toInt().coerceIn(-32768, 32767).toShort()
            out[f * 2 + 1] = (rr * g * 32767f).toInt().coerceIn(-32768, 32767).toShort()
        }
        // Normalise to about -6 dBFS.
        val peak = out.maxOf { abs(it.toInt()) }.coerceAtLeast(1)
        val k = 16400f / peak
        for (i in out.indices) out[i] = (out[i] * k).toInt().coerceIn(-32768, 32767).toShort()
        return Pcm(rate, 2, out)
    }
}
