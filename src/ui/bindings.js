// Mounts every UI component into the app frame. The only ui/ file that knows the overall
// layout. The stage holds the 3D canvas (scene/ renders into it) plus HTML overlays owned by
// ui/: the scenario field note and the inspector card on the left, the toolbar bottom right.
import { strings } from './strings.js';
import { toggleSimple } from '../store/actions.js';
import { mount as mountHeader } from './components/header/header.js';
import { mount as mountComponentList } from './components/componentList/componentList.js';
import { mount as mountInspector } from './components/inspector/inspector.js';
import { mount as mountStageTools } from './components/stageTools/stageTools.js';
import { mount as mountScenarioPanel } from './components/scenarioPanel/scenarioPanel.js';
import { mount as mountScenarioNote } from './components/scenarioPanel/scenarioNote.js';
import { mount as mountFhiGauge } from './components/fhiGauge/fhiGauge.js';
import { mount as mountAiCard } from './components/aiCard/aiCard.js';
import { mount as mountAiVsThreshold } from './components/aiVsThreshold/aiVsThreshold.js';
import { mount as mountBottomTabs } from './components/bottomTabs/bottomTabs.js';
import { mount as mountCharts } from './components/charts/charts.js';
import { mount as mountNodeFlow } from './components/nodeFlow/nodeFlow.js';
import { mount as mountFormulaPanel } from './components/formulaPanel/formulaPanel.js';
import { mount as mountNetworkMap } from './components/networkMap/networkMap.js';
import { mount as mountPowerPanel } from './components/powerPanel/powerPanel.js';
import { mount as mountAbout } from './components/aboutOverlay/aboutOverlay.js';
import { mount as mountPresentation } from './components/presentationMode/presentationMode.js';

import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/controls.css';
import './styles/components/header.css';
import './styles/components/panel.css';
import './styles/components/componentList.css';
import './styles/components/stageOverlay.css';
import './styles/components/scenarioPanel.css';
import './styles/components/scenarioNote.css';
import './styles/components/fhiGauge.css';
import './styles/components/aiCard.css';
import './styles/components/aiVsThreshold.css';
import './styles/components/bottomTabs.css';
import './styles/components/charts.css';
import './styles/components/nodeFlow.css';
import './styles/components/formulaPanel.css';
import './styles/components/networkMap.css';
import './styles/components/powerPanel.css';
import './styles/components/aboutOverlay.css';

/**
 * Builds the frame and mounts components.
 * @param {HTMLElement} root
 * @param {{ store: object, dispatch: Function }} ctx
 * @returns {{ stageEl: HTMLElement }} the 3D stage element for scene/ to render into
 */
export function mountUI(root, ctx) {
  root.innerHTML = `
    <div class="app">
      <div class="region-header"></div>
      <aside class="region-left" aria-label="${strings.regions.components}"></aside>
      <main class="region-stage" aria-label="${strings.regions.stage}">
        <div class="stage-ui stage-ui--left">
          <div class="stage-ui__note"></div>
          <div class="stage-ui__insp"></div>
        </div>
        <div class="stage-ui stage-ui--tools"></div>
      </main>
      <aside class="region-right" aria-label="${strings.regions.status}">
        <div data-mount="scenario"></div>
        <div data-mount="fhi"></div>
        <div data-mount="ai"></div>
        <div data-mount="vs"></div>
        <button type="button" class="right-more" data-more>${strings.moreDetail}</button>
      </aside>
      <div class="region-bottom"></div>
      <div class="about-root"></div>
    </div>`;

  const $ = (sel) => root.querySelector(sel);
  mountHeader($('.region-header'), ctx);
  mountComponentList($('.region-left'), ctx);
  mountScenarioNote($('.stage-ui__note'), ctx);
  mountInspector($('.stage-ui__insp'), ctx);
  mountStageTools($('.stage-ui--tools'), ctx);
  mountScenarioPanel($('[data-mount="scenario"]'), ctx);
  mountFhiGauge($('[data-mount="fhi"]'), ctx);
  mountAiCard($('[data-mount="ai"]'), ctx);
  mountAiVsThreshold($('[data-mount="vs"]'), ctx);

  const panels = mountBottomTabs($('.region-bottom'), ctx);
  mountCharts(panels.charts, ctx);
  mountNodeFlow(panels.flow, ctx);
  mountFormulaPanel(panels.formulas, ctx);
  mountNetworkMap(panels.network, ctx);
  mountPowerPanel(panels.power, ctx);

  $('[data-more]').addEventListener('click', () => ctx.dispatch(toggleSimple()));

  mountAbout($('.about-root'), ctx);
  mountPresentation($('.app'), ctx);

  return { stageEl: $('.region-stage') };
}
