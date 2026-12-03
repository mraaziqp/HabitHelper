import { NeuralStage, PatternInterrupt } from '../types/override';

export const NEURAL_STAGES: NeuralStage[] = [
  {
    id: 'stage_1',
    minHours: 0,
    maxHours: 8,
    title: 'Acute Nicotine Clearance (0–8h)',
    receptorState:
      'Serum nicotine half-life (~2h) is actively dropping; alpha-4-beta-2 nicotinic receptors are signaling early deprivation spikes.',
    dopamineStatus:
      'Tonic dopamine in the nucleus accumbens dips slightly below baseline, creating micro-restlessness during laptop task switches.',
    wfhRiskProfile: 'High reflex reach during code compiles, tab switches, and Slack lulls.',
    deskAction:
      'Move any water vessel into the exact desk coordinates where your vape used to sit. Every hand reach triggers a 250ml water sip.',
  },
  {
    id: 'stage_2',
    minHours: 8,
    maxHours: 24,
    title: 'Acetylcholine Rebound (8–24h)',
    receptorState:
      'Nicotine metabolites (cotinine) are clearing via renal pathways; endogenous acetylcholine receptors begin un-desensitizing.',
    dopamineStatus:
      'Phasic dopamine sensitivity to artificial spikes is high—boredom feels sharper because your brain expects instant aerosol hits.',
    wfhRiskProfile: 'Mid-afternoon cognitive fog and urge to "reward" yourself after finishing a ticket.',
    deskAction:
      'Replace post-task rewards with a 90-second stand-and-stretch away from the keyboard plus 3 physiological double-inhale sighs.',
  },
  {
    id: 'stage_3',
    minHours: 24,
    maxHours: 72,
    title: 'Peak Receptor Recalibration (24–72h)',
    receptorState:
      'Nicotine is fully cleared from bloodstream; upregulated nAChRs are screaming for stimulation before receptor pruning initiates.',
    dopamineStatus:
      'Lowest natural tonic dopamine window. Expect irritability and intense 180-second boredom waves while staring at screens.',
    wfhRiskProfile: 'Critical danger zone: zero social friction at home makes quick store runs or delivery apps tempting.',
    deskAction:
      'Keep wallet/cards in another room during work blocks and pre-load cold sparkling water or sugar-free mints within arm reach.',
  },
  {
    id: 'stage_4',
    minHours: 72,
    maxHours: 168,
    title: 'Basal Ganglia Remapping (Days 3–7)',
    receptorState:
      'Physical nicotine withdrawal has peaked and is subsiding. nAChR density begins measurable downregulation toward non-smoker levels.',
    dopamineStatus:
      'Natural reward circuits are recovering sensitivity; everyday focus tasks begin generating steady intrinsic dopamine again.',
    wfhRiskProfile: 'Cue-induced cravings triggered by specific work routines (morning coffee, lunch break, 4pm slump).',
    deskAction:
      'Log every single trigger immediately so we overwrite the motor loop with a physical desk replacement.',
  },
  {
    id: 'stage_5',
    minHours: 168,
    maxHours: 504,
    title: 'Cue Extinction Phase (Days 7–21)',
    receptorState:
      'Receptor density is normalizing rapidly. Cravings are now 90% psychological habit loops, not chemical dependency.',
    dopamineStatus:
      'Prefrontal cortex executive control strengthens over impulsive striatal urges; craving waves shorten in intensity.',
    wfhRiskProfile: 'Complacency ("I beat it, one hit won’t hurt") or high-stress work deadlines.',
    deskAction:
      'Review your Debt Waterfall daily before opening work tabs—anchor every clean day to Rands permanently removed from lenders.',
  },
  {
    id: 'stage_6',
    minHours: 504,
    maxHours: null,
    title: 'Receptor Normalization (Day 21+)',
    receptorState:
      'nAChR counts match non-nicotine baselines. Vascular oxygen delivery and prefrontal blood flow operate at clean capacity.',
    dopamineStatus:
      'Baseline dopamine homeostasis restored. Work-from-home boredom no longer hijacks your motor cortex into seeking nicotine.',
    wfhRiskProfile: 'Rare environmental or high-fatigue outliers.',
    deskAction:
      'Maintain automated debt transfers on payday and treat zero-nicotine focus as your permanent operating baseline.',
  },
];

export function getNeuralStage(hoursClean: number): NeuralStage {
  for (const stage of NEURAL_STAGES) {
    if (stage.maxHours === null || hoursClean < stage.maxHours) {
      if (hoursClean >= stage.minHours) {
        return stage;
      }
    }
  }
  return NEURAL_STAGES[0];
}

export const PATTERN_INTERRUPTS: PatternInterrupt[] = [
  {
    id: 'chair_squats',
    title: 'Do 15 chair squats right now',
    durationSeconds: 60,
    protocol:
      'Stand up from your laptop immediately. Execute 15 crisp bodyweight squats tapping your chair without sitting down, then shake out your arms for 15 seconds.',
    mechanism:
      'Forces large-muscle glucose uptake and norepinephrine release, overriding the sedentary laptop boredom signal in under 45 seconds.',
    deskSetup: 'Zero equipment · Step 30cm back from your desk chair',
  },
  {
    id: 'ice_water_straw',
    title: 'Drink a full glass of ice water through a straw',
    durationSeconds: 60,
    protocol:
      'Fill a tall glass with cold/ice water and drink the entire glass slowly through a straw. Satisfies the oral-motor draw reflex without nicotine.',
    mechanism:
      'Directly hijacks the hand-to-mouth and inhalation motor pattern while stimulating cold oral thermoreceptors.',
    deskSetup: 'Keep an insulated tumbler + metal straw next to your laptop',
  },
  {
    id: 'walk_outside',
    title: 'Walk outside for 2 minutes without your phone',
    durationSeconds: 120,
    protocol:
      'Leave your laptop, phone, and wallet on your desk. Step outside into daylight or fresh air and walk briskly for 2 minutes before returning.',
    mechanism:
      'Breaks screen tunnel-vision and triggers optic flow, suppressing amygdala craving loops while resetting prefrontal focus.',
    deskSetup: 'Phone stays face-down on desk · Zero wallet access',
  },
  {
    id: 'cold_shock',
    title: 'Cold water shock on wrists and face',
    durationSeconds: 60,
    protocol:
      'Walk to the sink and run cold tap water over both inner wrists for 20 seconds, then splash cold water across your face and cheekbones 3 times.',
    mechanism:
      'Activates the mammalian dive reflex via the vagus nerve, immediately dropping heart rate and snapping limbic craving loops.',
    deskSetup: 'Return to desk with a chilled water bottle',
  },
  {
    id: 'desk_sprint',
    title: '2-minute hands-busy desk reset sprint',
    durationSeconds: 60,
    protocol:
      'Grab a stress ball, grip strengthener, or microfiber cloth and wipe down your keyboard and desk surface. Keep both hands occupied on a tactile task.',
    mechanism:
      'Directly occupies the sensorimotor hand-to-mouth pathway with incompatible fine motor execution.',
    deskSetup: 'Keep a grip tool or cloth pinned beside your trackpad',
  },
  {
    id: 'isometric_press',
    title: '45-second isometric desk press',
    durationSeconds: 60,
    protocol:
      'Place both palms flat under your desk edge (or against a doorframe) and push at 75% max effort for 15 seconds. Rest 5 seconds. Repeat 3 rounds.',
    mechanism:
      'Produces immediate proprioceptive muscle tension and endogenous dopamine/endorphin rebound without leaving your workstation.',
    deskSetup: 'Seated or standing directly at your desk',
  },
];

export function assignTriggerReplacement(description: string): {
  replacement: string;
  category: 'boredom' | 'transition' | 'stress' | 'habitual';
} {
  const lower = description.toLowerCase();

  if (
    lower.includes('compil') ||
    lower.includes('load') ||
    lower.includes('wait') ||
    lower.includes('render') ||
    lower.includes('bored') ||
    lower.includes('scroll') ||
    lower.includes('meeting') ||
    lower.includes('call')
  ) {
    return {
      category: 'boredom',
      replacement:
        'Keep a grip strengthener or tactile pen beside your trackpad; on every loading/waiting screen, execute 15 squeezes + 1 deep physiological sigh.',
    };
  }

  if (
    lower.includes('lunch') ||
    lower.includes('coffee') ||
    lower.includes('breakfast') ||
    lower.includes('dinner') ||
    lower.includes('morning') ||
    lower.includes('wake') ||
    lower.includes('finish') ||
    lower.includes('after')
  ) {
    return {
      category: 'transition',
      replacement:
        'Anchor the transition with a crisp sensory cue: chew strong peppermint gum + drink 300ml cold sparkling water before touching your keyboard.',
    };
  }

  if (
    lower.includes('stress') ||
    lower.includes('bug') ||
    lower.includes('deadline') ||
    lower.includes('frustrat') ||
    lower.includes('angry') ||
    lower.includes('anxious') ||
    lower.includes('client')
  ) {
    return {
      category: 'stress',
      replacement:
        'Step back from desk immediately: run cold water over wrists for 20s and complete 15 chair squats before returning to solve the blocker.',
    };
  }

  return {
    category: 'habitual',
    replacement:
      'Relocate a chilled water bottle to your dominant hand’s vape spot and perform 3 slow double-inhale sighs whenever the automatic reach occurs.',
  };
}

export function generateRelapseRootCausePatches(
  amountSpent: number,
  unitCost: number
): string[] {
  return [
    `Friction Audit: Identify the exact 10-minute window prior to spending R ${amountSpent.toFixed(
      2
    )}—move payment cards/banking shortcuts off instant-access reach during high-risk WFH blocks.`,
    `Trigger Pre-Loading: Treat the next 72 hours as acute receptor recalibration; pre-stage cold water, mints, and a desk grip tool before opening your laptop.`,
    `Financial Containment: That single purchase (${
      unitCost > 0 ? (amountSpent / unitCost).toFixed(1) : '1.0'
    }x unit) has been logged into your Debt Liability ledger—deploy the 60s Pattern Interrupt immediately on the first boredom spike tomorrow.`,
  ];
}
