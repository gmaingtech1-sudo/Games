package com.spacetoscale.creatorteam.ui

import com.spacetoscale.creatorteam.AppContainer
import com.spacetoscale.creatorteam.domain.Agent

/**
 * Starts a new team conversation with [prompt] sent to [agent], and opens it.
 * Used by analysis and review buttons so every AI answer can be reviewed,
 * improved, approved or rejected in the usual way.
 */
fun startAiThread(app: AppContainer, nav: Nav, title: String, projectId: Long?, prompt: String, agents: Set<Agent>) {
    app.work.launch(
        key = "start-thread-${title.hashCode()}",
        label = "Starting conversation",
        onSuccess = { id: Long ->
            nav.to(ThreadRoute(id))
            app.work.launch("thread-$id-send", agents.joinToString(" and ") { it.label } + " ${if (agents.size > 1) "are" else "is"} writing") {
                app.collab.send(id, prompt, agents)
            }
        },
    ) { app.collab.createThread(title, projectId) }
}
