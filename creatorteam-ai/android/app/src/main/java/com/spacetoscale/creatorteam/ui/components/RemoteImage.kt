package com.spacetoscale.creatorteam.ui.components

import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.util.concurrent.TimeUnit

/** Tiny image loader for YouTube thumbnails and local files, with a memory cache. */
object Images {
    private val http by lazy { OkHttpClient.Builder().callTimeout(20, TimeUnit.SECONDS).build() }
    private val cache = object : LruCache<String, ImageBitmap>(24 * 1024 * 1024) {
        override fun sizeOf(key: String, value: ImageBitmap) = value.width * value.height * 4
    }

    fun cached(key: String): ImageBitmap? = cache.get(key)
    fun evict(key: String) { cache.remove(key) }

    suspend fun load(source: String, maxSize: Int = 900): ImageBitmap? = cache.get(source) ?: withContext(Dispatchers.IO) {
        runCatching {
            val bytes = if (source.startsWith("http")) {
                http.newCall(Request.Builder().url(source).build()).execute().use { if (it.isSuccessful) it.body.bytes() else null }
            } else {
                File(source).takeIf { it.exists() }?.readBytes()
            } ?: return@runCatching null
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
            var sample = 1
            while (bounds.outWidth / (sample * 2) >= maxSize) sample *= 2
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = sample })?.asImageBitmap()
        }.getOrNull()?.also { cache.put(source, it) }
    }
}

@Composable
fun RemoteImage(source: String?, contentDescription: String?, modifier: Modifier = Modifier, contentScale: ContentScale = ContentScale.Crop, version: Long = 0) {
    var bmp by remember(source, version) { mutableStateOf(source?.let { Images.cached(it) }) }
    LaunchedEffect(source, version) {
        if (source != null && bmp == null) bmp = Images.load(source)
    }
    val b = bmp
    if (b != null) Image(b, contentDescription, modifier, contentScale = contentScale)
    else Box(modifier.background(SpaceColors.SurfaceHigh))
}
