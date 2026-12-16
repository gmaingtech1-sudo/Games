package com.spacetoscale.creatorteam.media

import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** 16-bit PCM audio held in memory, interleaved by channel. */
class Pcm(val sampleRate: Int, val channels: Int, val samples: ShortArray) {
    val frames get() = samples.size / channels
    val durationMs get() = frames * 1000L / sampleRate
}

/** Minimal WAV (RIFF, 16-bit PCM) reader and writer. */
object WavIO {
    fun write(file: File, pcm: Pcm) {
        val dataBytes = pcm.samples.size * 2
        val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN).apply {
            put("RIFF".toByteArray()); putInt(36 + dataBytes); put("WAVE".toByteArray())
            put("fmt ".toByteArray()); putInt(16); putShort(1); putShort(pcm.channels.toShort())
            putInt(pcm.sampleRate); putInt(pcm.sampleRate * pcm.channels * 2); putShort((pcm.channels * 2).toShort()); putShort(16)
            put("data".toByteArray()); putInt(dataBytes)
        }
        file.outputStream().buffered().use { out ->
            out.write(header.array())
            val buf = ByteBuffer.allocate(8192).order(ByteOrder.LITTLE_ENDIAN)
            for (s in pcm.samples) {
                if (buf.remaining() < 2) { out.write(buf.array(), 0, buf.position()); buf.clear() }
                buf.putShort(s)
            }
            out.write(buf.array(), 0, buf.position())
        }
    }

    /** Reads a 16-bit PCM WAV file, or returns null if it's another format. */
    fun read(file: File): Pcm? {
        RandomAccessFile(file, "r").use { raf ->
            val head = ByteArray(12)
            if (raf.read(head) != 12 || String(head, 0, 4) != "RIFF" || String(head, 8, 4) != "WAVE") return null
            var channels = 0; var rate = 0; var bits = 0; var format = 0
            val chunkHead = ByteArray(8)
            while (raf.read(chunkHead) == 8) {
                val id = String(chunkHead, 0, 4)
                val size = ByteBuffer.wrap(chunkHead, 4, 4).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
                when (id) {
                    "fmt " -> {
                        val fmt = ByteArray(size.toInt()); raf.readFully(fmt)
                        val b = ByteBuffer.wrap(fmt).order(ByteOrder.LITTLE_ENDIAN)
                        format = b.short.toInt(); channels = b.short.toInt(); rate = b.int; b.int; b.short; bits = b.short.toInt()
                    }
                    "data" -> {
                        if (format != 1 || bits != 16 || channels == 0) return null
                        val len = minOf(size, raf.length() - raf.filePointer).toInt()
                        val bytes = ByteArray(len); raf.readFully(bytes)
                        val shorts = ShortArray(len / 2)
                        ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(shorts)
                        return Pcm(rate, channels, shorts)
                    }
                    else -> raf.seek(raf.filePointer + size + (size and 1))
                }
            }
        }
        return null
    }
}
