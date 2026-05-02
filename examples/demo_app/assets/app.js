const output = document.querySelector('#output');
const nameInput = document.querySelector('#name');

function write(value) {
  output.textContent = typeof value === 'string'
    ? value
    : JSON.stringify(value, null, 2);
}

console.log('demo app loaded');

window.addEventListener('pywebviewready', () => {
  document.querySelector('#greet').addEventListener('click', async () => {
    const result = await window.pywebview.api.greet(nameInput.value || 'Ada');
    write(result);
  });

  document.querySelector('#fail').addEventListener('click', async () => {
    try {
      await window.pywebview.api.fail();
    } catch (error) {
      console.error(error);
      write(`${error.name}: ${error.message}`);
    }
  });

  document.querySelector('#dialog').addEventListener('click', async () => {
    const result = await window.pywebview.api.open_dialog();
    write(result);
  });
});
