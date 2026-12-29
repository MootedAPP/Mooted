import assert from 'node:assert/strict';
import {visibleCategories} from '../src/category-visibility.js';
const categories=[{id:1},{id:2}],channels=[{categoryId:1},{categoryId:null}];
assert.deepEqual(visibleCategories(categories,channels),[{id:1}]);
assert.deepEqual(visibleCategories(categories,[]),[]);
assert.deepEqual(visibleCategories(categories,[{categoryId:'2'}]),[{id:2}]);
for(const permission of ['manageChannels','manageCommunity','administrator'])assert.deepEqual(visibleCategories(categories,[],{[permission]:true}),categories);
assert.deepEqual(visibleCategories(categories,[],{},true),categories);
assert.deepEqual(visibleCategories(categories,[],{manageRoles:true}),[]);
console.log('Category visibility checks passed for regular members, managers, admins and owners.');

import {categoryOptions,categoryTree} from '../src/category-tree.js';
const nested=[{id:1,name:'Games',parentId:null},{id:2,name:'Chess',parentId:1},{id:3,name:'Staff',parentId:null},{id:4,name:'Lost',parentId:99}];
assert.deepEqual(visibleCategories(nested,[{categoryId:2}]).map(item=>item.id),[1,2],'A category shows when only the one inside it has channels');
assert.deepEqual(visibleCategories(nested,[{categoryId:1}]).map(item=>item.id),[1]);
assert.deepEqual(categoryTree(nested).map(item=>[item.id,item.children.map(child=>child.id)]),[[1,[2]],[3,[]],[4,[]]],'One with a hidden parent stands on its own');
assert.deepEqual(categoryOptions(nested).map(item=>item.label),['Games','Games › Chess','Staff','Lost']);
console.log('Nested category checks passed.');
