function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function showSharedTopic(label) {
  for (let branch = label.closest('.mods-research-node'); branch;
    branch = branch.parentElement.closest('.mods-research-node')) {
    branch.open = true;
  }
  label.focus({preventScroll: true});
  label.scrollIntoView({block: 'nearest', inline: 'nearest'});
}

function renderTree(graph, target, targetLabel) {
  const tree = node('ul', undefined, 'mods-research-tree');
  const topics = new Map([[target, targetLabel]]);
  const branches = [{list: tree, parent: target, direct: true}];
  for (const {list, parent, direct} of branches) {
    for (const id of graph[parent].requires) {
      const topic = graph[id];
      const branch = node('li', undefined, 'mods-research-branch');
      const arrow = node('span', '↑', 'mods-research-arrow');
      arrow.setAttribute('aria-hidden', 'true');
      branch.append(arrow);
      if (!topic) {
        branch.append(node('span', `Unavailable research · ${id}`, 'mods-research-label'));
      } else if (topics.has(id)) {
        const shared = node('button', topic.name, 'mods-research-label mods-research-reference');
        shared.type = 'button';
        shared.append(node('span', 'Shared branch', 'mods-research-hint'));
        shared.addEventListener('click', () => showSharedTopic(topics.get(id)));
        branch.append(shared);
      } else if (topic.requires.length) {
        const details = node('details', undefined, 'mods-research-node');
        const heading = node('summary', topic.name, 'mods-research-label');
        heading.title = id;
        const requirements = node('ul', undefined, 'mods-research-tree');
        details.open = direct;
        details.append(heading, requirements);
        branch.append(details);
        topics.set(id, heading);
        branches.push({list: requirements, parent: id, direct: false});
      } else {
        const label = node('span', topic.name, 'mods-research-label');
        label.title = id;
        label.tabIndex = -1;
        branch.append(label);
        topics.set(id, label);
      }
      branch.dataset.research = id;
      branch.dataset.unlocks = parent;
      list.append(branch);
    }
  }
  return tree;
}

function renderRoute(graph, target) {
  const topic = graph[target];
  const route = node('section', undefined, 'mods-research-route');
  const targetLabel = node('h5', `Research target · ${topic.name}`);
  targetLabel.title = target;
  targetLabel.tabIndex = -1;
  route.append(targetLabel);
  if (!topic.requires.length) {
    route.append(node('p', 'No prerequisite research listed.'));
    return route;
  }

  route.append(node('p', 'Arrows point from each prerequisite to the research it unlocks.'),
    renderTree(graph, target, targetLabel));
  return route;
}

export function appendResearchPathway(container, graph, unlocks) {
  const targets = unlocks.filter(id => graph[id]);
  if (!targets.length) return;
  const details = node('details', undefined, 'mods-research-pathway');
  const heading = node('summary');
  const toggle = node('span', undefined, 'mods-stat-toggle');
  toggle.setAttribute('aria-hidden', 'true');
  heading.append(toggle, node('span', 'Research pathway'));
  details.append(heading);
  details.addEventListener('toggle', () => {
    if (details.open && details.childElementCount === 1) {
      details.append(...targets.map(id => renderRoute(graph, id)));
    }
  });
  container.append(details);
}
