package com.rjmsgrecover.notification

import android.app.Activity
import android.graphics.Color
import android.media.MediaPlayer
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.MediaController
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.VideoView
import java.io.File

/**
 * Lightweight built-in video player so preserved videos, reels, and status clips play
 * directly inside RJ MsgRecover without needing an external video app.
 */
class MediaPlayerActivity : Activity() {

    companion object {
        const val EXTRA_PATH = "extra_path"
        const val EXTRA_TITLE = "extra_title"
    }

    private var videoView: VideoView? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val rawPath = intent.getStringExtra(EXTRA_PATH) ?: run {
            finish()
            return
        }
        val titleText = intent.getStringExtra(EXTRA_TITLE) ?: "Video"

        val cleanPath = if (rawPath.startsWith("file://")) {
            Uri.parse(rawPath).path ?: rawPath.removePrefix("file://")
        } else rawPath
        val file = File(cleanPath)

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.BLACK)
        }

        val spinner = ProgressBar(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
        }

        val errorLabel = TextView(this).apply {
            setTextColor(Color.WHITE)
            textSize = 15f
            gravity = Gravity.CENTER
            visibility = View.GONE
            setPadding(48, 48, 48, 48)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
        }

        val vv = VideoView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
                Gravity.CENTER
            )
        }
        videoView = vv

        val controller = MediaController(this)
        controller.setAnchorView(vv)
        vv.setMediaController(controller)

        vv.setOnPreparedListener { mp ->
            spinner.visibility = View.GONE
            mp.isLooping = false
            vv.start()
            controller.show(3000)
        }
        vv.setOnErrorListener { _, _, _ ->
            spinner.visibility = View.GONE
            errorLabel.text = "Could not play this video inline. Try 'Open externally' or 'Save to phone'."
            errorLabel.visibility = View.VISIBLE
            true
        }

        if (file.exists()) {
            vv.setVideoURI(Uri.fromFile(file))
        } else if (rawPath.startsWith("content://") || rawPath.startsWith("http")) {
            vv.setVideoURI(Uri.parse(rawPath))
        } else {
            spinner.visibility = View.GONE
            errorLabel.text = "Video file not found."
            errorLabel.visibility = View.VISIBLE
        }

        // Top overlay bar with Back button and Title
        val header = FrameLayout(this).apply {
            setBackgroundColor(0x88000000.toInt())
            setPadding(24, 64, 24, 24)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.TOP
            )
        }

        val closeBtn = ImageButton(this).apply {
            setImageResource(android.R.drawable.ic_menu_close_clear_cancel)
            setBackgroundColor(Color.TRANSPARENT)
            setColorFilter(Color.WHITE)
            setOnClickListener { finish() }
            layoutParams = FrameLayout.LayoutParams(96, 96, Gravity.START or Gravity.CENTER_VERTICAL)
        }

        val titleView = TextView(this).apply {
            text = titleText
            setTextColor(Color.WHITE)
            textSize = 16f
            setSingleLine(true)
            setPadding(112, 0, 24, 0)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER_VERTICAL
            )
        }

        header.addView(closeBtn)
        header.addView(titleView)

        root.addView(vv)
        root.addView(spinner)
        root.addView(errorLabel)
        root.addView(header)

        setContentView(root)
    }

    override fun onPause() {
        super.onPause()
        try {
            videoView?.pause()
        } catch (_: Exception) {}
    }

    override fun onDestroy() {
        super.onDestroy()
        try {
            videoView?.stopPlayback()
        } catch (_: Exception) {}
    }
}
