export function setupContact(onSent) {
  const form = document.querySelector('#contact-form')
  form.addEventListener('submit', async event => {
    event.preventDefault()
    const status = form.querySelector('[role=status]'), button = form.querySelector('button')
    button.disabled = true
    status.textContent = 'Sending…'
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Web3Forms access keys are public by design: they only allow sending to the owner's inbox
        body: JSON.stringify({ access_key: '0456e20e-36cf-450f-83cd-cc792a4ab70e', subject: 'New message from your portfolio', ...Object.fromEntries(new FormData(form)) }),
      })
      if (!response.ok) throw new Error(`Web3Forms answered ${response.status}`)
      form.reset()
      status.textContent = "Message sent. Thank you!"
      onSent()
    } catch (error) {
      console.error(error)
      status.textContent = "That didn't send. Please email royasmit345@gmail.com instead."
    } finally {
      button.disabled = false
    }
  })
}
