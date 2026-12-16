package com.spacetoscale.creatorteam

import android.app.Application

class CreatorTeamApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
