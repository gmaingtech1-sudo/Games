package com.spacetoscale.creatorteam

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.spacetoscale.creatorteam.ui.AppRoot
import com.spacetoscale.creatorteam.ui.theme.CreatorTeamTheme

class MainActivity : ComponentActivity() {
    private val container get() = (application as CreatorTeamApp).container

    override fun onCreate(savedInstanceState: Bundle?) {
        setTheme(R.style.Theme_CreatorTeam)
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) handleLink(intent)
        setContent {
            CreatorTeamTheme { AppRoot(container) }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleLink(intent)
    }

    /** Google sends you back here after you allow (or refuse) YouTube access. */
    private fun handleLink(intent: Intent?) {
        val uri: Uri = intent?.data ?: return
        if (uri.scheme != "creatorteam" || uri.host != "oauth") return
        val ok = uri.getQueryParameter("status") == "ok"
        val message = uri.getQueryParameter("message")
        val c = container
        c.work.launch(
            key = "oauth-return",
            label = "Checking YouTube connection",
            success = if (ok) "YouTube connected. Loading your channel…" else null,
        ) {
            c.connection.refresh()
            if (ok) {
                runCatching { c.channel.refreshChannel() }
                runCatching { c.channel.refreshVideos() }
            }
        }
        if (!ok) c.work.message(message ?: "YouTube wasn't connected.")
    }
}
