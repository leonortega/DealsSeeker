package expo.modules.dealsseekerback

import android.os.Build
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.annotation.RequiresApi
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Android system Back for the app shell (APP.SHELL.001-R18).
 *
 * The app enables predictive back (`android:enableOnBackInvokedCallback`), and in
 * that mode the platform dispatches Back through `OnBackInvokedDispatcher`
 * instead of the legacy `Activity.onBackPressed` path React Native's
 * `BackHandler` listens to. This module registers the modern callback so the JS
 * shell can answer Back (close a sheet, leave the immersive view, or ask before
 * exiting) instead of the activity finishing on its own.
 *
 * `setEnabled(false)` unregisters it again, which restores the default Back
 * behaviour (sheets and routes handle it natively).
 */
class DealsSeekerBackModule : Module() {
  private var invokedCallback: OnBackInvokedCallback? = null
  private var legacyCallback: OnBackPressedCallback? = null

  private fun activity(): ComponentActivity? = appContext.currentActivity as? ComponentActivity

  @RequiresApi(Build.VERSION_CODES.TIRAMISU)
  private fun enablePredictive(activity: ComponentActivity) {
    if (invokedCallback == null) {
      invokedCallback = OnBackInvokedCallback { sendEvent(EVENT_BACK_INVOKED) }
    }
    activity.onBackInvokedDispatcher.registerOnBackInvokedCallback(
      OnBackInvokedDispatcher.PRIORITY_DEFAULT,
      invokedCallback!!
    )
  }

  @RequiresApi(Build.VERSION_CODES.TIRAMISU)
  private fun disablePredictive(activity: ComponentActivity) {
    invokedCallback?.let { activity.onBackInvokedDispatcher.unregisterOnBackInvokedCallback(it) }
    invokedCallback = null
  }

  private fun enable() {
    val activity = activity() ?: return

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      enablePredictive(activity)
      return
    }

    // Android 12 and older still use the legacy dispatcher.
    if (legacyCallback == null) {
      legacyCallback = object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          sendEvent(EVENT_BACK_INVOKED)
        }
      }
    }
    activity.onBackPressedDispatcher.addCallback(legacyCallback!!)
  }

  private fun disable() {
    val activity = activity() ?: return

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      disablePredictive(activity)
      return
    }

    legacyCallback?.remove()
    legacyCallback = null
  }

  override fun definition() = ModuleDefinition {
    Name("DealsSeekerBack")

    Events(EVENT_BACK_INVOKED)

    Function("setEnabled") { enabled: Boolean ->
      if (enabled) enable() else disable()
    }

    OnDestroy {
      disable()
    }
  }

  private companion object {
    const val EVENT_BACK_INVOKED = "backInvoked"
  }
}
