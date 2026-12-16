package com.spacetoscale.creatorteam

import com.spacetoscale.creatorteam.data.remote.ApiException
import com.spacetoscale.creatorteam.data.remote.BackendClient
import com.spacetoscale.creatorteam.data.remote.ChatMessageDto
import com.spacetoscale.creatorteam.data.remote.ChatRequest
import com.spacetoscale.creatorteam.data.settings.MemoryTokenProvider
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Before
import org.junit.Test
import java.io.File

class BackendClientTest {
    private lateinit var server: MockWebServer
    private val tokens = MemoryTokenProvider("tok-123")
    private lateinit var client: BackendClient

    @Before fun start() {
        server = MockWebServer().apply { start() }
        client = BackendClient(tokens, { server.url("/").toString() })
    }

    @After fun stop() { server.shutdown() }

    private fun json(code: Int, body: String) = MockResponse().setResponseCode(code).setHeader("content-type", "application/json").setBody(body)

    @Test fun sendsBearerTokenAndParsesStatus() = runTest {
        server.enqueue(json(200, """{"version":"1.0.0","services":{"openai":{"configured":true,"model":"m"},"anthropic":{"configured":false},"youtube":{"oauthConfigured":true,"connected":true,"writeAccess":false},"extra":1}}"""))
        val s = client.status()
        assertTrue(s.services.openai.configured)
        assertFalse(s.services.anthropic.configured)
        assertTrue(s.services.youtube.connected)
        val req = server.takeRequest()
        assertEquals("Bearer tok-123", req.getHeader("Authorization"))
        assertEquals("/v1/status", req.path)
    }

    @Test fun mapsNotConfiguredError() = runTest {
        server.enqueue(json(503, """{"error":{"code":"service_not_configured","message":"Claude is not configured on the backend yet.","service":"anthropic"}}"""))
        try {
            client.chat(ChatRequest(provider = "anthropic", messages = listOf(ChatMessageDto("user", "hi"))))
            fail("expected an error")
        } catch (e: ApiException.Http) {
            assertTrue(e.needsConfiguration)
            assertEquals("anthropic", e.service)
            assertEquals("Claude is not configured on the backend yet.", e.message)
        }
    }

    @Test fun mapsYouTubePermissionAndUnauthorised() = runTest {
        server.enqueue(json(403, """{"error":{"code":"youtube_permission_needed","message":"Allow editing first."}}"""))
        server.enqueue(json(401, """{"error":{"code":"unauthorized","message":"Sign in again."}}"""))
        val e1 = runCatching { client.youtubeStatus() }.exceptionOrNull() as ApiException.Http
        assertTrue(e1.youtubePermissionNeeded)
        val e2 = runCatching { client.youtubeStatus() }.exceptionOrNull() as ApiException.Http
        assertTrue(e2.unauthorized)
    }

    @Test fun nonJsonErrorsGetReadableMessages() = runTest {
        server.enqueue(MockResponse().setResponseCode(502).setBody("<html>Bad gateway</html>"))
        val e = runCatching { client.status() }.exceptionOrNull() as ApiException.Http
        assertTrue(e.message!!.contains("502"))
    }

    @Test fun noTokenMeansNotSignedIn() = runTest {
        tokens.setToken(null)
        assertTrue(runCatching { client.status() }.exceptionOrNull() is ApiException.NotSignedIn)
        assertEquals(0, server.requestCount)
    }

    @Test fun downloadsBinaryAudio() = runTest {
        server.enqueue(MockResponse().setResponseCode(200).setHeader("content-type", "audio/mpeg").setBody("MP3DATA"))
        val out = File.createTempFile("tts", ".mp3")
        client.tts(com.spacetoscale.creatorteam.data.remote.TtsRequest("openai", "fable", "Hello"), out)
        assertEquals("MP3DATA", out.readText())
        assertTrue(server.takeRequest().body.readUtf8().contains("\"voice\":\"fable\""))
        out.delete()
    }

    @Test fun thumbnailUploadSendsRawImage() = runTest {
        server.enqueue(json(200, """{"ok":true,"thumbnailUrl":"https://i.ytimg.com/x.jpg"}"""))
        val bytes = byteArrayOf(-1, -40, -1, 1, 2, 3)
        val res = client.setThumbnail("vid12345", bytes, "image/jpeg")
        assertEquals("https://i.ytimg.com/x.jpg", res.thumbnailUrl)
        val req = server.takeRequest()
        assertEquals("/v1/youtube/videos/vid12345/thumbnail", req.path)
        assertEquals("image/jpeg", req.getHeader("Content-Type"))
        assertEquals(6L, req.bodySize)
    }

    @Test fun urlRules() {
        assertEquals("https://example.com/", BackendClient.validateBaseUrl("example.com").toString())
        assertEquals("http://192.168.1.20:8787/", BackendClient.validateBaseUrl("http://192.168.1.20:8787/").toString())
        assertTrue(runCatching { BackendClient.validateBaseUrl("http://example.com") }.exceptionOrNull() is ApiException.BadUrl)
        assertTrue(BackendClient.isLocalHost("10.0.2.2"))
        assertTrue(BackendClient.isLocalHost("172.20.1.1"))
        assertFalse(BackendClient.isLocalHost("172.32.1.1"))
        assertFalse(BackendClient.isLocalHost("8.8.8.8"))
    }
}
