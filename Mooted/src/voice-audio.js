export function voicePlayback(participant, preferences={}, outputVolume=100, deafened=false) {
  const value=Number(preferences.volume??100),master=Number(outputVolume);
  return {muted:Boolean(deafened||preferences.muted||preferences.deafened||participant?.serverMuted||participant?.serverDeafened),
    volume:Math.max(0,Math.min(1,(Number.isFinite(value)?value:100)/100*(Number.isFinite(master)?master:100)/100))};
}
