import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { evaluateDelivery } from '../src/delivery-workflow.mjs';

const projectId = 'DEMO-OFFICE';
const purpose = 'handoff';

export function fixture() {
  const ids = ['REQ', 'BEP', 'TIDP', 'MIDP', 'ARS', 'MEP', 'QA', 'CLASH', 'QTO'];
  const refs = Object.fromEntries(ids.map(id => [id, { id, revision: '02' }]));
  const models=['ARS','MEP'].map(id=>({...refs[id],frame:'GRID-A',units:'mm'}));
  const tidp=[{id:'L02-FEDERATION',owner:'Coordination team',due:'2027-01-08',acceptance:'Model level 02, shared origin and checked discipline links'}];
  return { projectId, purpose, sources:Object.values(refs).map(r=>({...r,projectId,status:'Published'})),
    plan:{requirements:refs.REQ,bep:refs.BEP,tidpSources:[refs.TIDP],midpSource:refs.MIDP,tidp,midp:structuredClone(tidp)},models,
    qa:{report:refs.QA,models,openBlocking:0},
    coordination:{report:refs.CLASH,models,issues:[{id:'CL-17',status:'resolved',decisionBasis:'Duct revised; rerun on ARS 02 + MEP 02 found clearance'}]},
    quantity:{report:refs.QTO,models,measurementRule:'Net duct centerline length in metres',exclusions:['temporary ductwork'],spotCheck:'Sample run MEP-201: 3.2 m from checked view'},
    handoff:{recipient:'Project delivery team',milestone:'L02-FEDERATION',sources:Object.values(refs)} };
}

// Synthetic CDE entries and independent review records for this one exchange.
const reviewed = fixture();
const { plan, models, qa, coordination, quantity, handoff } = reviewed;
const modelRefs = models.map(({ id, revision }) => ({ id, revision }));
const [issue] = coordination.issues;
const reviews = {
  'delivery-plan': { refs: [plan.requirements, plan.bep, ...plan.tidpSources, plan.midpSource], record: plan },
  'model-qa': { refs: [...modelRefs, qa.report], record: { models, qa } },
  'issue-decision': { refs: [coordination.report, { issueId: issue.id }], record: issue },
  'clash-review': { refs: [...modelRefs, coordination.report], record: coordination },
  'quantity-review': { refs: [...modelRefs, quantity.report], record: quantity },
  handoff: { refs: handoff.sources, record: handoff },
};
const canRead = request => reviewed.sources.some(source => source.projectId === request.projectId &&
  source.id === request.id && source.revision === request.revision);

export const syntheticHost = {
  canRead,
  informationProfile: {
    projectId,
    id: 'DEMO-CDE',
    revision: '01',
    purposes: {
      [purpose]: {
        policyRef: 'DEMO-CDE-RULES/01',
        allowed: [{ informationState: 'Published', suitabilityCode: 'SIM-DELIVERY' }],
      },
    },
  },
  readAuthorizedMetadata({ context, id, revision }) {
    if (context?.purpose !== purpose || !canRead({ projectId: context.projectId, id, revision })) return;
    return {
      projectId, id, revision, informationState: 'Published', suitabilityCode: 'SIM-DELIVERY',
      classification: 'SIM-BIM-INFO', currentForPurpose: true,
    };
  },
  independentlyReviewed(request) {
    return request.projectId === projectId && request.purpose === purpose && Object.hasOwn(reviews, request.kind) &&
      isDeepStrictEqual(request.informationManagement, {
        mode: 'profiled', profile: { id: 'DEMO-CDE', revision: '01' }, policyRef: 'DEMO-CDE-RULES/01',
      }) && isDeepStrictEqual({ refs: request.refs, record: request.record }, reviews[request.kind]);
  },
};
if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const result=evaluateDelivery(fixture(),syntheticHost);
  console.log(JSON.stringify(result,null,2));
  if(result.status!=='ready_for_handoff') process.exitCode=1;
}
