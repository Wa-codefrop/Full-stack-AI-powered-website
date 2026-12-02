// Configuration failures get a safe, visible state instead of a blank application.
void import('./main').catch(() => {
  const root = document.getElementById('root');
  if (!root) return;
  const main = document.createElement('main');
  main.style.cssText =
    'max-width:32rem;margin:15vh auto;padding:2rem;font:1rem system-ui;line-height:1.6';
  const heading = document.createElement('h1');
  heading.textContent = 'Workspace unavailable';
  const message = document.createElement('p');
  message.textContent =
    'The workspace could not be opened. Please reload or contact the workspace administrator.';
  main.append(heading, message);
  root.replaceChildren(main);
});
