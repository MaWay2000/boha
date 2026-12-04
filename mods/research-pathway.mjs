function prerequisiteStages(graph, target) {
  const depths = new Map();
  const visiting = new Set();
  const unresolved = new Set();
  function depth(id) {
    if (depths.has(id)) return depths.get(id);
    if (visiting.has(id) || !graph[id]) {
      unresolved.add(id);
      return null;
    }
    visiting.add(id);
    const parents = graph[id].requires.map(depth);
    visiting.delete(id);
    const result = parents.includes(null) ? null : 1 + Math.max(0, ...parents);
    depths.set(id, result);
    return result;
  }
  depth(target);

  const stages = new Map();
  for (const [id, level] of depths) {
    if (id === target || level === null) continue;
    if (!stages.has(level)) stages.set(level, []);
    stages.get(level).push(id);
  }
  return {stages: [...stages].sort(([a], [b]) => a - b).map(([, ids]) => ids), unresolved};
}

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function renderRoute(graph, target) {
  const topic = graph[target];
  const route = node('section', undefined, 'mods-research-route');
  route.append(node('h5', `Research target · ${topic.name}`));
  if (!topic.requires.length) {
    route.append(node('p', 'No prerequisite research listed.'));
    return route;
  }

  const direct = topic.requires.map(id => graph[id]?.name || id).join(' · ');
  route.append(node('p', `Direct prerequisites · ${direct}`));
  const {stages, unresolved} = prerequisiteStages(graph, target);
  if (stages.length) {
    const ordered = node('ol', undefined, 'mods-research-stages');
    for (const ids of stages) {
      const step = node('li');
      const topics = node('ul');
      for (const id of ids) {
        const requirement = node('li', graph[id].name);
        requirement.title = id;
        topics.append(requirement);
      }
      step.append(topics);
      ordered.append(step);
    }
    route.append(ordered);
  }
  if (unresolved.size) {
    const names = [...unresolved].map(id => graph[id]?.name || id).join(', ');
    route.append(node('p', `Unresolved prerequisites · ${names}`));
  }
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
