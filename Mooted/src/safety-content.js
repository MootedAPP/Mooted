// Edit /content/safety/*.md, topics.json and articles.json.
import {safetyTopics,safetyGuides} from './generated/site-content.js';
export {safetyTopics,safetyGuides};
export const safetyGuidePath=guide=>`/safety/${guide.topic}/${guide.slug}`;
export const guidesIn=topic=>safetyGuides.filter(guide=>guide.topic===topic.id);
export const readingMinutes=guide=>Math.max(1,Math.round(guide.sections.flat().join(' ').split(/\s+/).length/200));

// The addresses are /safety, /safety/<topic> and /safety/<topic>/<guide>.
export function safetyPage(path){
  const [,topicId,slug,...rest]=path.split('/').filter(Boolean),topic=safetyTopics.find(item=>item.id===topicId),guide=safetyGuides.find(item=>item.topic===topicId&&item.slug===slug);
  return topicId&&!topic||slug&&!guide||rest.length?{missing:true}:{topic,guide};
}
export const safetyTitle=path=>{const {topic,guide,missing}=safetyPage(path);return `${missing?'Guide not found':guide?.title||topic?.name||'Safety Library'} | Mooted`};

// Guides with every word in them. Matches in the title come first.
export function findSafetyGuides(query){
  const words=query.toLowerCase().split(/\s+/).filter(Boolean),has=text=>words.every(word=>text.toLowerCase().includes(word));
  const found=safetyGuides.filter(guide=>has([guide.title,guide.description,safetyTopics.find(topic=>topic.id===guide.topic).name,...guide.sections.flat()].join(' ')));
  return [...found.filter(guide=>has(guide.title)),...found.filter(guide=>!has(guide.title))];
}
