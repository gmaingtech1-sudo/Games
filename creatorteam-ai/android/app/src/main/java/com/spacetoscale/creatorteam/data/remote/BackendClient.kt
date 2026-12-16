package com.spacetoscale.creatorteam.data.remote

import com.spacetoscale.creatorteam.data.settings.TokenProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import kotlinx.serialization.serializer
import okhttp3.Call
import okhttp3.Callback
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import java.io.File
import java.io.IOException
import java.net.InetAddress
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/** Everything that can go wrong talking to the backend, in words the app can show. */
sealed class ApiException(message: String) : Exception(message) {
    /** No backend address saved yet. */
    class NoBackend : ApiException("Connect the app to your CreatorTeam AI backend in Settings first.")
    class NotSignedIn : ApiException("Sign in to your backend in Settings first.")
    class Network(cause: IOException) : ApiException(
        "Couldn't reach your backend. Check your internet connection and the backend address. (${cause.message ?: cause.javaClass.simpleName})",
    )
    class Http(val status: Int, val code: String, message: String, val service: String?) : ApiException(message) {
        /** The backend works, but this service hasn't been given an API key. */
        val needsConfiguration get() = code == "service_not_configured"
        val youtubeNotConnected get() = code == "youtube_not_connected"
        val youtubePermissionNeeded get() = code == "youtube_permission_needed"
        val unauthorized get() = status == 401
    }
    class BadUrl(message: String) : ApiException(message)
}

val Throwable.userMessage: String
    get() = message ?: "Something went wrong."

class BackendClient(
    private val tokens: TokenProvider,
    private val baseUrlProvider: suspend () -> String,
    private val http: OkHttpClient = defaultHttpClient(),
) {
    val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
        encodeDefaults = true
        coerceInputValues = true
    }

    // ---- public API -------------------------------------------------------

    suspend fun health(url: String): HealthResponse {
        val base = validateBaseUrl(url)
        val req = Request.Builder().url(base.newBuilder().addPathSegment("health").build()).get().build()
        return execute(req, serializer())
    }

    suspend fun login(url: String, accessCode: String, deviceName: String): LoginResponse {
        val base = validateBaseUrl(url)
        val req = Request.Builder()
            .url(base.newBuilder().addPathSegments("v1/auth/login").build())
            .post(encode(LoginRequest(accessCode, deviceName)))
            .build()
        return execute(req, serializer())
    }

    suspend fun logout() = post<OkResponse, Map<String, String>>("v1/auth/logout", emptyMap())
    suspend fun status(): StatusResponse = get("v1/status")
    suspend fun sessions(): SessionsResponse = get("v1/auth/sessions")
    suspend fun revokeSession(id: String): OkResponse = delete("v1/auth/sessions/$id")
    suspend fun usage(days: Int = 30): UsageResponse = get("v1/usage", mapOf("days" to days.toString()))

    suspend fun chat(request: ChatRequest): ChatResponse = post("v1/ai/chat", request)
    suspend fun models(refresh: Boolean = false): ModelsResponse = get("v1/ai/models", if (refresh) mapOf("refresh" to "1") else emptyMap())
    suspend fun image(request: ImageRequest): ImageResponse = post("v1/ai/image", request)

    suspend fun voices(provider: String): VoicesResponse = get("v1/media/voices", mapOf("provider" to provider))
    suspend fun tts(request: TtsRequest, out: File) = download("v1/media/tts", encode(request), out)
    suspend fun music(request: MusicRequest, out: File) = download("v1/media/music", encode(request), out)
    suspend fun sfx(request: SfxRequest, out: File) = download("v1/media/sfx", encode(request), out)
    suspend fun startVideo(request: VideoJobRequest): VideoJobResponse = post("v1/media/video/jobs", request)
    suspend fun videoStatus(jobId: String): VideoJobResponse = get("v1/media/video/jobs/$jobId")
    suspend fun downloadVideo(jobId: String, out: File) = download("v1/media/video/jobs/$jobId/content", null, out)

    suspend fun youtubeStatus(): YouTubeStatus = get("v1/youtube/status")
    suspend fun youtubeConnect(write: Boolean): ConnectResponse = post("v1/youtube/connect", ConnectRequest(if (write) "write" else "read"))
    suspend fun youtubeDisconnect(): OkResponse = post("v1/youtube/disconnect", emptyMap<String, String>())
    suspend fun channel(): ChannelDto = get("v1/youtube/channel")
    suspend fun videos(limit: Int = 50): VideosResponse = get("v1/youtube/videos", mapOf("limit" to limit.toString()))
    suspend fun dailyAnalytics(start: String, end: String): DailyResponse =
        get("v1/youtube/analytics/daily", mapOf("startDate" to start, "endDate" to end))
    suspend fun videoAnalytics(start: String, end: String, limit: Int = 25): VideoAnalyticsResponse =
        get("v1/youtube/analytics/videos", mapOf("startDate" to start, "endDate" to end, "limit" to limit.toString()))
    suspend fun retention(videoId: String): RetentionResponse = get("v1/youtube/analytics/retention", mapOf("videoId" to videoId))
    suspend fun updateVideo(videoId: String, request: UpdateVideoRequest): UpdateVideoResponse =
        send("v1/youtube/videos/$videoId", "PATCH", encode(request), serializer())
    suspend fun setThumbnail(videoId: String, bytes: ByteArray, mime: String): SetThumbnailResponse =
        send("v1/youtube/videos/$videoId/thumbnail", "POST", bytes.toRequestBody(mime.toMediaType()), serializer())

    // ---- plumbing ---------------------------------------------------------

    private suspend fun base(): HttpUrl {
        val url = baseUrlProvider()
        if (url.isBlank()) throw ApiException.NoBackend()
        return validateBaseUrl(url)
    }

    private suspend fun authed(path: String, query: Map<String, String> = emptyMap()): Request.Builder {
        val token = tokens.token() ?: throw ApiException.NotSignedIn()
        val url = base().newBuilder().addPathSegments(path).apply { query.forEach { (k, v) -> addQueryParameter(k, v) } }.build()
        return Request.Builder().url(url).header("Authorization", "Bearer $token")
    }

    private suspend inline fun <reified T> get(path: String, query: Map<String, String> = emptyMap()): T =
        execute(authed(path, query).get().build(), serializer())

    private suspend inline fun <reified T> delete(path: String): T = execute(authed(path).delete().build(), serializer())

    private suspend inline fun <reified T, reified B> post(path: String, body: B): T =
        execute(authed(path).post(encode(body)).build(), serializer())

    private suspend fun <T> send(path: String, method: String, body: RequestBody, s: KSerializer<T>): T =
        execute(authed(path).method(method, body).build(), s)

    private inline fun <reified B> encode(body: B): RequestBody =
        json.encodeToString(serializer<B>(), body).toRequestBody(JSON)

    private suspend fun download(path: String, body: RequestBody?, out: File): File {
        val builder = authed(path)
        val req = if (body != null) builder.post(body).build() else builder.get().build()
        val response = call(req)
        response.use { res ->
            if (!res.isSuccessful) throw httpError(res)
            withContext(Dispatchers.IO) {
                out.parentFile?.mkdirs()
                val tmp = File(out.path + ".part")
                res.body.byteStream().use { input -> tmp.outputStream().use { input.copyTo(it) } }
                if (!tmp.renameTo(out)) {
                    tmp.copyTo(out, overwrite = true)
                    tmp.delete()
                }
            }
        }
        return out
    }

    private suspend fun <T> execute(req: Request, s: KSerializer<T>): T {
        val response = call(req)
        return response.use { res ->
            val text = withContext(Dispatchers.IO) { res.body.string() }
            if (!res.isSuccessful) throw httpError(res, text)
            try {
                json.decodeFromString(s, text)
            } catch (e: Exception) {
                throw ApiException.Http(res.code, "bad_response", "The backend sent a reply the app couldn't read. Is the address right?", null)
            }
        }
    }

    private fun httpError(res: Response, bodyText: String? = null): ApiException {
        val text = bodyText ?: runCatching { res.body.string() }.getOrNull().orEmpty()
        val detail = runCatching { json.decodeFromString(ErrorBody.serializer(), text).error }.getOrNull()
        if (detail != null) return ApiException.Http(res.code, detail.code, detail.message, detail.service)
        val msg = when (res.code) {
            404 -> "The backend doesn't have this feature. Check the address points at a CreatorTeam AI backend."
            in 500..599 -> "The backend had a problem (HTTP ${res.code}). Try again in a moment."
            else -> "The backend answered with HTTP ${res.code}."
        }
        return ApiException.Http(res.code, "http_${res.code}", msg, null)
    }

    private suspend fun call(req: Request): Response = suspendCancellableCoroutine { cont ->
        val call = http.newCall(req)
        cont.invokeOnCancellation { call.cancel() }
        call.enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                if (cont.isActive) cont.resumeWithException(ApiException.Network(e))
            }
            override fun onResponse(call: Call, response: Response) {
                if (cont.isActive) cont.resume(response) else response.close()
            }
        })
    }

    companion object {
        private val JSON = "application/json; charset=utf-8".toMediaType()

        fun defaultHttpClient(): OkHttpClient = OkHttpClient.Builder()
            .connectTimeout(20, TimeUnit.SECONDS)
            .readTimeout(5, TimeUnit.MINUTES)
            .writeTimeout(60, TimeUnit.SECONDS)
            .callTimeout(12, TimeUnit.MINUTES)
            .retryOnConnectionFailure(true)
            .build()

        /**
         * Accepts https addresses, and plain http only for addresses on your own
         * network (so a backend running on your computer can be tested).
         */
        fun validateBaseUrl(raw: String): HttpUrl {
            var text = raw.trim().trimEnd('/')
            if (!text.startsWith("http://") && !text.startsWith("https://")) text = "https://$text"
            val url = text.toHttpUrlOrNull() ?: throw ApiException.BadUrl("That doesn't look like a web address.")
            if (url.scheme == "http" && !isLocalHost(url.host)) {
                throw ApiException.BadUrl("Use an https:// address. Plain http is only allowed for a backend on your own Wi-Fi.")
            }
            return url.newBuilder().query(null).fragment(null).build()
        }

        fun isLocalHost(host: String): Boolean {
            if (host == "localhost" || host.endsWith(".local") || host == "10.0.2.2") return true
            val parts = host.split('.').mapNotNull { it.toIntOrNull() }
            if (parts.size != 4) return false
            val (a, b) = parts
            return a == 10 || a == 127 || (a == 192 && b == 168) || (a == 172 && b in 16..31) || (a == 100 && b in 64..127)
        }

        @Suppress("unused")
        private fun isPrivate(address: InetAddress) = address.isSiteLocalAddress || address.isLoopbackAddress
    }
}
