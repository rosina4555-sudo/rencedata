import PaystackPop from '@paystack/inline-js'

/** Open the Paystack popup for a transaction the backend already initialised. */
export function openPaystack({ accessCode, onClose }) {
  if (!accessCode) throw new Error('Payment gateway did not return an access code.')

  return new Promise((resolve, reject) => {
    let settled = false
    const popup = new PaystackPop()

    popup.resumeTransaction(accessCode, {
      onSuccess: (transaction) => {
        settled = true
        resolve(transaction?.reference || transaction?.trxref || accessCode)
      },
      onCancel: () => {
        if (settled) return
        if (onClose) onClose()
        reject(new Error('Payment cancelled'))
      },
      onError: (err) => {
        if (settled) return
        if (onClose) onClose()
        reject(new Error(err?.message || 'Payment failed. Please try again.'))
      },
    })
  })
}
