import assert from 'node:assert/strict'
import {groupCommunityMembers} from '../src/member-groups.js'

const roles=[
  {id:1,name:'Owner',position:10,hoisted:false,color:'#fff'},
  {id:2,name:'Admin',position:8,hoisted:true,color:'#f00'},
  {id:3,name:'Helper',position:4,hoisted:true,color:'#0f0'},
  {id:4,name:'Admin',position:2,hoisted:true,color:'#00f'},
]
const members=[
  {id:1,online:true,roleIds:[1]},
  {id:2,online:false,roleIds:[1,2]},
  {id:3,online:true,roleIds:[3]},
  {id:4,online:true,roleIds:[1,2,3]},
  {id:5,online:true,roleIds:[4]},
]
const groups=groupCommunityMembers(members,roles)
assert.deepEqual(groups.map(group=>group.key),['role:2','role:3','role:4','online','offline'])
assert.deepEqual(groups[0].members.map(member=>member.id),[4])
assert.equal(groups[0].color,'#f00')
assert.deepEqual(groups[3].members.map(member=>member.id),[1])
assert.deepEqual(groups[4].members.map(member=>member.id),[2])
assert.deepEqual(groupCommunityMembers([],roles),[])
assert.equal(groupCommunityMembers([members[3]],roles.map(role=>({...role,hoisted:false})))[0].key,'online')
console.log('Member grouping checks passed: highest hoisted role, hierarchy, duplicate names, and offline fallback.')
