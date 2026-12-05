// Add your work here. Each entry can include links to code, demos, papers, or datasets.
// Example shape:
// { section: "research", title: "Study title", date: "2026", status: "In progress",
//   description: "The research question and my role.",
//   links: [{ label: "Preprint", url: "https://example.org/preprint" }] }
const work = [
  {
    section: "past",
    title: "Solar Flow",
    description: "An adaptive shading prototype that moves colored liquid through patterned acrylic to change the light passing through it.",
    links: [{ label: "View project", url: "./solar-flow/index.html" }],
  },
  {
    section: "research",
    title: "Exploring the Acoustic Properties of 3D Chladni Geometries",
    status: "Submitted to a conference · Decision pending",
    description: "A study of sound absorption in 3D-printed structures inspired by Chladni patterns.",
    links: [{ label: "View project", url: "./chladni/index.html" }],
  },
];

const emptyMessages = {
  current: "Current projects will appear here.",
  past: "Completed projects will appear here.",
  research: "Studies, papers, and other research will appear here.",
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

for (const [section, message] of Object.entries(emptyMessages)) {
  const container = document.querySelector(`#${section} .cards`);
  const entries = work.filter((entry) => entry.section === section);
  if (!entries.length) {
    container.append(element("p", message, "empty"));
    continue;
  }

  for (const entry of entries) {
    const card = element("article", "", "card");
    card.append(element("h3", entry.title));
    const meta = [entry.date, entry.status].filter(Boolean).join(" · ");
    if (meta) card.append(element("p", meta, "meta"));
    if (entry.description) card.append(element("p", entry.description));

    const links = element("div", "", "links");
    for (const { label, url } of entry.links ?? []) {
      if (!/^(https?:\/\/|\.\/)/i.test(url)) continue;
      const link = element("a", label);
      link.href = url;
      links.append(link);
    }
    if (links.childElementCount) card.append(links);
    container.append(card);
  }
}


