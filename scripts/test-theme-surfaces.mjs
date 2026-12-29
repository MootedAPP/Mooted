import assert from 'node:assert/strict';
import {colourPresets,themeVariables} from '../src/colour-themes.js';
for(const preset of [...colourPresets,{id:'custom-blue',name:'Blue',colours:['#163d88','#257fb7'],angle:145,intensity:60}])for(const base of ['dark','light'])for(const intensity of [0,50,100]){
 const vars=themeVariables({...preset,intensity},base);
 for(const key of ['--ct-panel','--ct-sidebar','--ct-raised'])assert.match(vars[key],/^rgb\(\d+ \d+ \d+\)$/,'Opaque surface required: '+key);
 assert.doesNotMatch(vars['--ct-solid'],/rgba|transparent|\//);
 for(const key of ['--ct-layer-rail','--ct-layer-sidebar','--ct-layer-main','--ct-layer-header'])assert.match(vars[key],/ \/ \d+%\)$/,key+' must let the workspace gradient show');
 assert.equal([...vars['--ct-gradient'].matchAll(/rgb\(/g)].length,preset.colours.length);
}
const blue=themeVariables({id:'blue',name:'Blue',colours:['#163d88','#257fb7'],angle:90,intensity:90});
const channels=blue['--ct-panel'].match(/\d+/g).map(Number);assert.ok(channels[2]>channels[0]&&channels[2]>channels[1],'Blue themes must keep blue surfaces');
assert.equal(themeVariables(null),null);
console.log('All presets and custom themes preserve every gradient stop and layer workspace surfaces at every intensity in light and dark modes.');
