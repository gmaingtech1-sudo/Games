package com.spacetoscale.creatorteam.ui.theme

import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color

object SpaceColors {
    val Black = Color(0xFF03050D)
    val Navy = Color(0xFF0A1030)
    val NavyLight = Color(0xFF121A45)
    val Surface = Color(0xFF0E1538)
    val SurfaceHigh = Color(0xFF16204D)
    val Outline = Color(0xFF2A3570)
    val Blue = Color(0xFF3D7BFF)
    val Purple = Color(0xFF8B5CF6)
    val Cyan = Color(0xFF22D3EE)
    val Pink = Color(0xFFEC4899)
    val Text = Color(0xFFE6ECFF)
    val TextMuted = Color(0xFF9AA6D6)
    val TextFaint = Color(0xFF6874A8)
    val Success = Color(0xFF34D399)
    val Warning = Color(0xFFFBBF24)
    val Error = Color(0xFFF87171)

    // Team member colours, used consistently everywhere.
    val Owner = Color(0xFFE6ECFF)
    val ChatGpt = Color(0xFF10B981)
    val Claude = Color(0xFFF59E0B)

    val PrimaryGradient = Brush.horizontalGradient(listOf(Blue, Purple))
    val AccentGradient = Brush.linearGradient(listOf(Cyan, Blue, Purple))
}
