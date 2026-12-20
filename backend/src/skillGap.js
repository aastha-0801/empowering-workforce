function normalizeSkill(value) {
  return value.trim().toLocaleLowerCase('en-IN');
}

export function compareSkills(userSkills, requiredSkills, skillAlternatives = []) {
  const listedByName = new Map(
    userSkills.map((skill) => [normalizeSkill(skill.name), skill]),
  );
  const requiredUnique = [
    ...new Map(requiredSkills.map((name) => [normalizeSkill(name), { label: name, alternatives: [name] }])).values(),
    ...skillAlternatives
      .filter((group) => Array.isArray(group) && group.length > 1)
      .map((group) => ({ label: group.join(' or '), alternatives: group })),
  ];

  const matchedSkills = [];
  const matchedSkillEvidence = [];
  const requirementsWithoutProfileEvidence = [];
  for (const requirement of requiredUnique) {
    const matchedAlternative = requirement.alternatives.find((alternative) => listedByName.has(normalizeSkill(alternative)));
    if (matchedAlternative) {
      matchedSkills.push(requirement.label);
      const profileSkill = listedByName.get(normalizeSkill(matchedAlternative));
      matchedSkillEvidence.push({ requirement: requirement.label, matchedSkill: profileSkill.name, evidence: profileSkill.evidence ?? '' });
    } else {
      requirementsWithoutProfileEvidence.push(requirement.label);
    }
  }

  const requiredNames = new Set(requiredUnique.flatMap(({ alternatives }) => alternatives.map(normalizeSkill)));
  const additionalListedSkills = [...new Set(
    userSkills
      .filter((skill) => !requiredNames.has(normalizeSkill(skill.name)))
      .map((skill) => skill.name),
  )];
  const coveragePercentage = requiredUnique.length === 0
    ? 0
    : Math.round((matchedSkills.length / requiredUnique.length) * 100);

  return {
    method: 'Trimmed, case-insensitive exact skill-name comparison; any one explicitly stated alternative satisfies its OR group',
    comparison: {
      requiredSkillCount: requiredUnique.length,
      matchedCount: matchedSkills.length,
      requirementsWithoutProfileEvidenceCount: requirementsWithoutProfileEvidence.length,
      coveragePercentage,
    },
    matchedSkills,
    matchedSkillEvidence,
    requirementsWithoutProfileEvidence,
    additionalListedSkills,
    interpretation: 'Rule-based evidence comparison only. A requirement without profile evidence is not proof that the person lacks that ability. This is not an ML prediction or a hiring recommendation.',
  };
}