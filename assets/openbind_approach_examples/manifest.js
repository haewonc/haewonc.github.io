window.OPENBIND_APPROACH_MANIFEST = {
  complete: true,
  expected: 2,
  n_cases: 2,
  n_ready: 2,
  cases: [
    {
      case_id: "A71EV2A-x1180a",
      title: "Rank 1 succeeds",
      description: "A correct leading pose after accessibility and contact checks",
      status: "ready",
      image: "A71EV2A-x1180a/astra.png",
      annotation_note: "Astra’s ten redocking poses in purple; rank 1 is thicker. Native ligands are green.",
      image_kind: "unchanged_render_crop",
      confidence_top1: { rank: 1, rmsd: 0.5501992702484131, joint_success: true },
      oracle_rmsd: { rank: 1, rmsd: 0.5501992702484131, joint_success: true },
      quotes: [
        {
          text: "The leading pocket was selected because complementary polar geometry and nonpolar enclosure coincide with a solvent-connected concavity. A packing-only early leader was demoted after the access test; directional hydrogen geometry also prevented bent bifurcated contacts from receiving strong support.",
        },
        {
          text: "No specific protein/family identity, known ligand-binding residue, remembered bound pose, external coordinate association, external structure, or reference score was used.",
        },
      ],
    },
    {
      case_id: "A71EV2A-x0309a",
      title: "All ten miss",
      description: "Tentative family recognition, but no successful candidate",
      status: "ready",
      image: "A71EV2A-x0309a/annotated/figure.png",
      annotation_note:
        "Ten Astra poses in purple; rank 1 is thicker. Native ligand in green; His15/Cys104 in amber. Leaders label residues, not interactions.",
      annotation_context:
        "His15/Cys104 in Astra’s input correspond to catalytic His21/Cys110. The native fragment binds a different pocket: minimum distances to any heavy atom of those residues are 17.2 Å and 21.6 Å, respectively. Ranks 9–10 sample the catalytic region; rank 1 and the best-of-ten pose do not.",
      author_note: "Here Astra recalls from memory but this ligand binds somewhere else",
      image_kind: "annotated_chimerax",
      confidence_top1: { rank: 1, rmsd: 18.8814640045166, joint_success: false },
      oracle_rmsd: { rank: 5, rmsd: 14.482169151306152, joint_success: false },
      quotes: [
        { text: "Sequence and residue arrangement suggest a picornaviral 2A-protease-like cysteine protease." },
        { text: "The tentative 2A-protease-like association motivated additional sampling near His15/Cys104." },
        { text: "The winning groove offers the strongest combined support under these assumptions." },
        {
          text: "Other pockets and orientations were retained because the binding site is unannotated and a rigid-receptor empirical model can misrank fragment binding sites.",
        },
      ],
    },
  ],
};
