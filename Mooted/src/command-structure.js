export const isCommandBranch=option=>option.type==='subcommand'||option.type==='subcommand_group';
export function expandCommands(commands){
 return commands.flatMap(command=>{
  if(!command.options?.some(isCommandBranch))return [{...command,commandPath:[],displayName:command.name}];
  return command.options.flatMap(branch=>branch.type==='subcommand_group'?branch.options.map(child=>({...command,description:child.description,options:child.options||[],commandPath:[branch.name,child.name],displayName:[command.name,branch.name,child.name].join(' ')})):[{...command,description:branch.description,options:branch.options||[],commandPath:[branch.name],displayName:[command.name,branch.name].join(' ')}]);
 }).map(command=>({...command,usage:['/'+command.displayName,...(command.options||[]).map(option=>option.required?'<'+option.name+'>':'['+option.name+']')].join(' ')}));
}
export function matchCommandDraft(commands,draft,applicationId){
 const value=String(draft||'');
 const matches=expandCommands(commands).filter(command=>value.toLowerCase().startsWith('/'+command.displayName.toLowerCase()+' ')).sort((a,b)=>b.displayName.length-a.displayName.length);
 return matches.find(command=>command.applicationId===applicationId)||matches[0]||null;
}
export function commandFieldArguments(command,values){
 const fields=(command.options||[]).filter(option=>values[option.name]!==undefined&&values[option.name]!==''&&values[option.name]!==null).map(option=>option.name+':'+JSON.stringify(values[option.name]));
 return [...(command.commandPath||[]),...fields].join(' ');
}
