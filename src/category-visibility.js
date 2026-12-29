// Channels have already been filtered through the viewer's viewChannel permission.
export function visibleCategories(categories,channels,permissions={},owner=false){
 if(owner||permissions.administrator||permissions.manageChannels||permissions.manageCommunity)return categories;
 const populated=new Set(channels.map(channel=>String(channel.categoryId)).filter(id=>id!=='null'&&id!=='undefined'));
 // A category that only holds other categories shows as long as one of those does.
 for(const category of categories)if(category.parentId!=null&&populated.has(String(category.id)))populated.add(String(category.parentId));
 return categories.filter(category=>populated.has(String(category.id)));
}
