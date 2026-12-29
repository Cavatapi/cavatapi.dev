// Project descriptions are based on the local project READMEs.
// Browser builds open separately so the portfolio stays lightweight.
const projectDetails = {
  pumpkin: {
    title: 'Pumpkin Watch',
    category: 'JAVA / LIBGDX / PLAYABLE BROWSER GAME',
    description: 'Defend a moonlit farm through waves of monsters. Plant defenses, build a loadout of tarot cards and Black Cats, and take on the Skeleton King. The browser demo is the actual offline solo edition, with the Java simulation compiled to JavaScript using TeaVM.',
    demoUrl: './games/pumpkin-watch/',
    stack: ['Java', 'libGDX / GWT', 'TeaVM', 'Web Workers'],
    highlights: ['Fixed-step simulation runs in a dedicated worker, separate from rendering.', 'Solo progression includes shops, upgrades, boss encounters, and portable saves.', 'The full project also includes an authoritative multiplayer server for 2–8 players; this demo is solo.'],
    image: './images/pumpkin-watch.jpg',
    imageAlt: 'Pumpkin Watch title artwork with a pumpkin and scarecrow guarding a moonlit farmhouse',
    note: 'Desktop: WASD or arrows to move, click to attack, and 1–5 to plant. Touch controls are available on mobile. The optional offline download is about 57 MB.',
  },
  runelite: {
    title: 'RuneLite plugins',
    category: 'PLUGIN COLLECTION',
    description: 'Game systems and client experiments built around Old School RuneScape. These are development projects and prototypes; they require RuneLite rather than running in a web browser.',
    stack: ['Java', 'RuneLite', 'Python', 'MediaPipe'],
    items: [
      { title: 'Pose Rhythm', description: 'Webcam pose tracking drives the arms of a client-side character. A browser companion runs MediaPipe locally, while rhythm charts are generated from music.' },
      { title: 'First-person POV', description: 'An experimental eye-level camera with adjustable field of view and native camera integration. Targets the GPU renderer and a specific development client.' },
      { title: 'Runeopoly', description: 'A multiplayer property game with RuneLite as the player interface and an authoritative Python server for balances, deeds, auctions, and trades.' },
      { title: 'Mafia', description: 'A moderated social deduction game with private roles, lobby codes, member tokens, and asynchronous HTTP and WebSocket communication.' },
      { title: 'Rune Party Showdown', description: 'A party-style board game with minigames, built as a RuneLite plugin.' },
    ],
  },
  desserted: {
    title: 'Desserted',
    category: 'PROJECT SPOTLIGHT',
    category: 'GODOT / PLATFORMING ADVENTURE',
    description: 'Play as Flan, a custard hero following the Geleking’s trail to rescue Puddin. The Sugar Atlas connects six regions and 23 original courses, alongside The Crumbled Crown: a continuous climb with 24 saved checkpoints.',
    stack: ['Godot 4', 'GDScript', 'Custom movement', 'Level editor'],
    highlights: ['Ingredient-based movement combines painted surfaces, goo powers, momentum, and charged jumps.', 'An in-game level creator and eight Puzzle Lab challenges support rapid design and playtesting.', 'The overworld batches static terrain into a shared atlas, reducing draw calls in local benchmarks.'],
    image: './images/desserted-town.png',
    imageAlt: 'Actual Desserted screenshot showing Flan in Biscuit Borough on the Sugar Atlas',
    gallery: [{ src: './images/desserted-platforming.png', alt: 'Desserted platforming in The Crumbled Crown' }],
    note: 'Currently a playable desktop Godot prototype. A browser export is not included in this portfolio.',
  },
  ai: {
    title: 'AI projects & experiments',
    category: 'ARTIFICIAL INTELLIGENCE / EXPERIMENTS',
    description: 'Two explorations in reinforcement learning, with real training pipelines and tools to inspect what the agents are doing. These are local desktop projects, not pretrained web demos.',
    stack: ['Python', 'PyTorch', 'MCTS', 'PPO', 'Godot'],
    image: './images/connect-four-network.png',
    imageAlt: 'Connect Four Lab desktop interface displaying the neural network inspection panel',
    items: [
      { title: 'Connect Four Lab', description: 'A PyTorch policy/value CNN learns through self-play and PUCT Monte Carlo tree search. A Qt interface exposes network activations, action priors, tree visits, training, and checkpoint evaluation. Model strength depends on training and evaluation.' },
      { title: 'Road Hopper AI', description: 'A Godot road-crossing game and a PPO training pipeline share the same simulation. Includes parallel environments, checkpoint comparison, held-out validation, and a live training dashboard.' },
    ],
  },
};

const filters = document.querySelectorAll('[data-filter]');
const projects = document.querySelectorAll('.project');
const filterNote = document.querySelector('#filter-note');
for (const filter of filters) {
  filter.addEventListener('click', () => {
    const category = filter.dataset.filter;
    for (const item of filters) {
      const selected = item === filter;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    }
    let count = 0;
    for (const project of projects) {
      const visible = category === 'all' || project.dataset.category === category;
      project.hidden = !visible;
      if (visible) count++;
    }
    filterNote.textContent = category === 'all' ? 'Showing all 5 projects' : `Showing ${count} ${filter.textContent.trim()} project${count === 1 ? '' : 's'}`;
  });
}

const dialog = document.querySelector('#project-dialog');
const content = document.querySelector('#dialog-content');
let previousFocus;

function makeExternalLink(url, label) {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'text-link demo-link';
  link.textContent = label;
  return link;
}

function openProject(key, trigger) {
  const project = projectDetails[key];
  if (!project) return;
  previousFocus = trigger;
  document.querySelector('#dialog-title').textContent = project.title;
  document.querySelector('#dialog-category').textContent = project.category;
  document.querySelector('#dialog-description').textContent = project.description;
  content.replaceChildren();

  if (project.stack) {
    const stack = document.createElement('div');
    stack.className = 'project-stack';
    for (const technology of project.stack) {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = technology;
      stack.append(tag);
    }
    content.append(stack);
  }
  if (project.image) {
    const image = document.createElement('img');
    image.src = project.image;
    image.alt = project.imageAlt;
    image.className = 'project-screenshot';
    image.loading = 'lazy';
    content.append(image);
  }

  if (project.embedUrl) {
    const frame = document.createElement('iframe');
    frame.src = project.embedUrl;
    frame.title = `${project.title} interactive demo`;
    frame.className = 'demo-embed';
    frame.loading = 'lazy';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
    content.append(frame);
  }
  if (project.demoUrl) content.append(makeExternalLink(project.demoUrl, 'Play Pumpkin Watch ↗'));
  if (project.highlights) {
    const list = document.createElement('ul');
    list.className = 'project-highlights';
    for (const highlight of project.highlights) {
      const item = document.createElement('li');
      item.textContent = highlight;
      list.append(item);
    }
    content.append(list);
  }
  for (const screenshot of project.gallery || []) {
    const image = document.createElement('img');
    image.src = screenshot.src;
    image.alt = screenshot.alt;
    image.className = 'project-screenshot';
    image.loading = 'lazy';
    content.append(image);
  }
  if (project.note) {
    const note = document.createElement('p');
    note.className = 'project-note';
    note.textContent = project.note;
    content.append(note);
  }
  if (project.items?.length) {
    const list = document.createElement('ul');
    list.className = 'collection-list';
    for (const item of project.items) {
      const row = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = item.title;
      const description = document.createElement('p');
      description.textContent = item.description;
      row.append(title, description);
      if (item.url) row.append(makeExternalLink(item.url, 'Explore project ↗'));
      list.append(row);
    }
    content.append(list);
  }
  if (!project.embedUrl && !project.demoUrl && !project.items?.length && project.placeholderTitle) {
    const placeholder = document.createElement('div');
    placeholder.className = 'demo-placeholder';
    const icon = document.createElement('span');
    icon.className = 'placeholder-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✳';
    const title = document.createElement('h3');
    title.textContent = project.placeholderTitle;
    const description = document.createElement('p');
    description.textContent = project.placeholderDescription;
    placeholder.append(icon, title, description);
    content.append(placeholder);
  }
  dialog.showModal();
  document.body.style.overflow = 'hidden';
}

for (const trigger of document.querySelectorAll('[data-project]')) {
  trigger.addEventListener('click', () => openProject(trigger.dataset.project, trigger));
}
for (const close of document.querySelectorAll('.dialog-close, .dialog-done')) {
  close.addEventListener('click', () => dialog.close());
}
dialog.addEventListener('click', (event) => {
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  document.body.style.overflow = '';
  content.querySelectorAll('iframe').forEach((frame) => frame.remove());
  previousFocus?.focus();
});
