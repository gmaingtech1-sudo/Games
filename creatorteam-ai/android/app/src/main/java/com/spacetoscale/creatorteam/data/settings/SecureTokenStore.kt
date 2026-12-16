package com.spacetoscale.creatorteam.data.settings

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Keeps the backend session token encrypted with an AES key held in the
 * Android Keystore. The key never leaves the phone's secure hardware (where
 * available), so a copied backup of the app's files can't be used to sign in.
 */
class SecureTokenStore(context: Context) {
    private val prefs = context.getSharedPreferences("secure_session", Context.MODE_PRIVATE)

    @Synchronized
    fun read(): String? {
        val blob = prefs.getString(KEY_TOKEN, null) ?: return null
        return try {
            val raw = Base64.decode(blob, Base64.NO_WRAP)
            val iv = raw.copyOfRange(0, 12)
            val data = raw.copyOfRange(12, raw.size)
            val cipher = Cipher.getInstance(TRANSFORMATION)
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, iv))
            String(cipher.doFinal(data), Charsets.UTF_8)
        } catch (e: Exception) {
            // The key was lost (e.g. restored onto a new phone). Sign in again.
            prefs.edit().remove(KEY_TOKEN).apply()
            null
        }
    }

    @Synchronized
    fun write(token: String?) {
        if (token == null) {
            prefs.edit().remove(KEY_TOKEN).apply()
            return
        }
        val cipher = Cipher.getInstance(TRANSFORMATION)
        cipher.init(Cipher.ENCRYPT_MODE, key())
        val data = cipher.doFinal(token.toByteArray(Charsets.UTF_8))
        val blob = cipher.iv + data
        prefs.edit().putString(KEY_TOKEN, Base64.encodeToString(blob, Base64.NO_WRAP)).apply()
    }

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getEntry(ALIAS, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        gen.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build(),
        )
        return gen.generateKey()
    }

    companion object {
        private const val ALIAS = "creatorteam_session_key"
        private const val KEY_TOKEN = "token"
        private const val TRANSFORMATION = "AES/GCM/NoPadding"
    }
}

/** Abstraction so tests can use an in-memory token. */
interface TokenProvider {
    fun token(): String?
    fun setToken(token: String?)
}

class KeystoreTokenProvider(private val store: SecureTokenStore) : TokenProvider {
    @Volatile private var cached: String? = null
    @Volatile private var loaded = false

    override fun token(): String? {
        if (!loaded) {
            cached = store.read()
            loaded = true
        }
        return cached
    }

    override fun setToken(token: String?) {
        store.write(token)
        cached = token
        loaded = true
    }
}

class MemoryTokenProvider(private var value: String? = null) : TokenProvider {
    override fun token() = value
    override fun setToken(token: String?) { value = token }
}
