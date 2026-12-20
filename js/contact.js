import { supabase } from './supabase-client.js';
(function () {
  'use strict';
  const form = document.getElementById('contactForm');
  if (!form) return;
  const submitBtn = document.getElementById('contactSubmit');
  const originalButton = submitBtn.innerHTML;
  const toast = (message, type) => window.showToast ? window.showToast(message, type) : window.alert(message);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const message = document.getElementById('contactMessage').value.trim();
    const honeypot = document.getElementById('contactWebsite').value.trim();
    if (honeypot) { form.reset(); toast('Message sent successfully!', 'success'); return; }
    if (!name || name.length > 80 || !email || email.length > 254 || !message || message.length > 4000 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast('Please check your name, email address, and message.', 'error'); return;
    }
    submitBtn.disabled = true; submitBtn.textContent = 'Sending...';
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const { error } = await supabase.from('contact_messages').insert({ name, email, message }).abortSignal(controller.signal);
      if (error) throw error;
      toast('Message sent successfully!', 'success'); form.reset();
    } catch (error) {
      console.error('Contact submission failed:', error);
      if (error.name === 'AbortError' || error.code === '20') {
        toast('This is taking longer than expected. Please try again, or email me directly.', 'error');
      } else {
        toast('Your message could not be sent. Please check your connection and try again, or email me directly.', 'error');
      }
    } finally {
      window.clearTimeout(timeoutId);
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalButton;
    }
  });
})();
