document.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('mirai-theme');
  if (saved === 'dark') document.body.classList.add('dark');
  document.querySelectorAll('[data-theme-toggle], [data-theme-toggle-checkbox]').forEach((toggle) => {
    if (toggle.type === 'checkbox') toggle.checked = document.body.classList.contains('dark');
    toggle.addEventListener('click', () => {
      document.body.classList.toggle('dark');
      localStorage.setItem('mirai-theme', document.body.classList.contains('dark') ? 'dark' : 'light');
    });
  });
  document.querySelectorAll('[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!confirm('This action cannot be undone. Continue?')) event.preventDefault();
    });
  });
  const handleForm = document.querySelector('[data-handle-validation]');
  if (handleForm) {
    const output = document.getElementById('handleValidationStatus');
    const runValidation = async () => {
      const leetcode = handleForm.querySelector('[name="leetcodeUsername"]')?.value.trim();
      const codeforces = handleForm.querySelector('[name="codeforcesUsername"]')?.value.trim();
      if (!leetcode && !codeforces) return;
      output.textContent = 'Validating handles...';
      output.className = 'sync-note syncing';
      try {
        const params = new URLSearchParams();
        if (leetcode) params.set('leetcode', leetcode);
        if (codeforces) params.set('codeforces', codeforces);
        const response = await fetch(`/api/validate-handles?${params.toString()}`);
        const data = await response.json();
        const messages = [data.leetcode && `LeetCode: ${data.leetcode.message}`, data.codeforces && `Codeforces: ${data.codeforces.message}`].filter(Boolean);
        output.textContent = messages.join(' ');
        output.className = `sync-note ${data.leetcode?.valid === false || data.codeforces?.valid === false ? 'error-text' : 'success-text'}`;
      } catch (error) {
        output.textContent = 'Validation failed. Handles will be checked again during save.';
        output.className = 'sync-note error-text';
      }
    };
    handleForm.querySelectorAll('[name="leetcodeUsername"], [name="codeforcesUsername"]').forEach((input) => {
      input.addEventListener('blur', runValidation);
    });
  }
});
