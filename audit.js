// Audits a Google Tag Manager container export (Admin > Export Container).
// Browser: window.GTMAudit. Node: module.exports.
(function (root) {
  const TYPE_NAMES = { ua: 'Universal Analytics', gaawc: 'GA4 Configuration', gaawe: 'GA4 Event', googtag: 'Google Tag', html: 'Custom HTML', awct: 'Google Ads Conversion', sp: 'Google Ads Remarketing', gclidw: 'Conversion Linker' };

  const param = (tag, key) => (tag.parameter || []).find((p) => p.key === key)?.value;

  function audit(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    const cv = data.containerVersion;
    if (!cv) throw new Error('This is not a GTM container export (no "containerVersion" found)');
    const tags = cv.tag || [], triggers = cv.trigger || [], variables = cv.variable || [];
    const findings = [];
    const add = (level, area, name, msg) => findings.push({ level, area, name, msg });

    // Tags
    const usedTriggers = new Set();
    for (const t of tags) {
      const firing = t.firingTriggerId || [];
      firing.concat(t.blockingTriggerId || []).forEach((id) => usedTriggers.add(String(id)));
      if (!firing.length) add('bad', 'Tag', t.name, 'Has no firing trigger, so it never runs');
      if (t.paused) add('warn', 'Tag', t.name, 'Paused. Delete it if it is no longer needed');
      if (t.type === 'ua') add('bad', 'Tag', t.name, 'Universal Analytics stopped processing data in 2024. Remove this tag');
      if (t.type === 'html' && /fbq\(|gtag\(|_gaq|analytics\.js/.test(param(t, 'html') || '')) {
        add('warn', 'Tag', t.name, 'Custom HTML loads a vendor pixel. A template tag is easier to audit and respects consent settings');
      }
      if (['gaawe', 'awct', 'html', 'gaawc', 'googtag'].includes(t.type) && !t.consentSettings) {
        add('warn', 'Tag', t.name, 'No consent settings. Check that it waits for consent where Consent Mode v2 requires it');
      }
    }

    // Duplicate measurement IDs: two GA4 config or Google tags for one ID double-count page views.
    const byId = {};
    for (const t of tags.filter((x) => ['gaawc', 'googtag'].includes(x.type) && !x.paused)) {
      const id = param(t, 'measurementId') || param(t, 'tagId');
      if (id) (byId[id] = byId[id] || []).push(t.name);
    }
    for (const [id, names] of Object.entries(byId)) {
      if (names.length > 1) add('bad', 'Tag', names.join(', '), `${names.length} active tags load ${id}. This can double-count page views`);
    }

    // Triggers
    for (const tr of triggers) {
      if (!usedTriggers.has(String(tr.triggerId))) add('warn', 'Trigger', tr.name, 'Not used by any tag');
    }

    // Variables: a variable is used if {{Name}} appears anywhere else in the container.
    const blob = JSON.stringify({ tags, triggers, variables });
    for (const v of variables) {
      const ref = '{{' + v.name + '}}';
      const selfRefs = JSON.stringify(v).split(ref).length - 1;
      if (blob.split(ref).length - 1 - selfRefs <= 0) add('warn', 'Variable', v.name, 'Not referenced by any tag, trigger or variable');
    }

    const typeCounts = {};
    for (const t of tags) {
      const n = TYPE_NAMES[t.type] || t.type;
      typeCounts[n] = (typeCounts[n] || 0) + 1;
    }
    return {
      container: cv.container?.publicId || cv.container?.name || 'Unknown container',
      counts: { tags: tags.length, triggers: triggers.length, variables: variables.length },
      typeCounts,
      findings: findings.sort((a, b) => (a.level === b.level ? 0 : a.level === 'bad' ? -1 : 1)),
    };
  }

  const api = { audit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GTMAudit = api;
})(this);
