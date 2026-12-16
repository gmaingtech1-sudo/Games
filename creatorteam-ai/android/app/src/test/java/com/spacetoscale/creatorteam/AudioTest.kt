package com.spacetoscale.creatorteam

import com.spacetoscale.creatorteam.media.AmbientGenerator
import com.spacetoscale.creatorteam.media.AudioEdit
import com.spacetoscale.creatorteam.media.AudioEditor
import com.spacetoscale.creatorteam.media.MixSettings
import com.spacetoscale.creatorteam.media.Pcm
import com.spacetoscale.creatorteam.media.WavIO
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.sin

class AudioTest {
    private fun tone(seconds: Double, rate: Int = 24000, channels: Int = 1, amp: Double = 0.5): Pcm {
        val frames = (seconds * rate).toInt()
        val s = ShortArray(frames * channels) { i -> (sin(2 * PI * 440 * (i / channels) / rate) * amp * 32767).toInt().toShort() }
        return Pcm(rate, channels, s)
    }

    @Test fun wavRoundTrip() {
        val f = File.createTempFile("audio", ".wav")
        val p = tone(0.5, channels = 2)
        WavIO.write(f, p)
        val back = WavIO.read(f)!!
        assertEquals(p.sampleRate, back.sampleRate)
        assertEquals(p.channels, back.channels)
        assertArrayEquals(p.samples, back.samples)
        assertEquals(44L + p.samples.size * 2, f.length())
        f.delete()
    }

    @Test fun readRejectsNonWav() {
        val f = File.createTempFile("audio", ".mp3").apply { writeBytes(ByteArray(100) { 1 }) }
        assertEquals(null, WavIO.read(f))
        f.delete()
    }

    @Test fun trimGainAndFades() {
        val p = tone(2.0)
        val out = AudioEditor.apply(p, AudioEdit(trimStartMs = 500, trimEndMs = 1500, gainDb = -6f, fadeInMs = 100, fadeOutMs = 100))
        assertEquals(1000L, out.durationMs)
        assertEquals(0, out.samples.first().toInt())
        assertTrue(AudioEditor.peakDb(out) < AudioEditor.peakDb(p) - 5)
        assertTrue(abs(out.samples.last().toInt()) < 400)
    }

    @Test fun normaliseRaisesPeakToMinusOne() {
        val quiet = tone(0.5, amp = 0.1)
        val out = AudioEditor.apply(quiet, AudioEdit(normalise = true))
        assertEquals(-1f, AudioEditor.peakDb(out), 0.2f)
    }

    @Test fun resampleAndChannels() {
        val p = tone(1.0, rate = 24000, channels = 1)
        val n = AudioEditor.normaliseFormat(p)
        assertEquals(44100, n.sampleRate)
        assertEquals(2, n.channels)
        assertEquals(44100, n.frames, 2)
    }

    @Test fun mixAddsLeadInAndTailWithoutClipping() {
        val voice = tone(3.0, amp = 0.95)
        val music = tone(1.0, rate = 44100, channels = 2, amp = 0.95)
        val s = MixSettings(musicDb = -6f, loopMusic = true, musicLeadInMs = 1000, tailMs = 2000, musicFadeOutMs = 1000, duckMusic = true)
        val out = AudioEditor.mix(voice, music, s)
        assertEquals(6000L, out.durationMs, 5)
        assertTrue(out.samples.maxOf { abs(it.toInt()) } <= 32000)
        // Music plays during the lead-in, and the very end has faded out.
        assertTrue(out.samples.take(44100).any { abs(it.toInt()) > 1000 })
        assertTrue(abs(out.samples.last().toInt()) < 200)
    }

    @Test fun concatAddsGaps() {
        val a = tone(1.0); val b = tone(0.5)
        val out = AudioEditor.concat(listOf(a, b), gapMs = 250)
        assertEquals(1750L, out.durationMs)
    }

    @Test fun ambienceHasRequestedLengthAndSound() {
        for (preset in AmbientGenerator.Preset.entries) {
            val p = AmbientGenerator.generate(preset, 10, seed = 3)
            assertEquals(preset.name, 10_000L, p.durationMs)
            assertTrue(preset.name, AudioEditor.peakDb(p) > -30f)
            assertTrue(preset.name, AudioEditor.peakDb(p) <= 0f)
        }
    }

    private fun assertEquals(expected: Long, actual: Long, delta: Long) = assertTrue("expected $expected ± $delta but was $actual", abs(expected - actual) <= delta)
    private fun assertEquals(expected: Int, actual: Int, delta: Int) = assertTrue("expected $expected ± $delta but was $actual", abs(expected - actual) <= delta)
}
