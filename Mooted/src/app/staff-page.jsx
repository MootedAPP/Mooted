// The staff dashboard with the panels that live elsewhere.
import React from 'react';
import {StaffDashboard} from '../staff-dashboard.jsx';
import {StaffStatusPanel} from '../../status/status-page.jsx';
import {StaffBotVerifications} from '../bot-verification.jsx';
import {StaffDesktopReleases} from '../staff-desktop-releases.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {StaffCommunityUpdates, StaffDiscoveryApplications} from './staff-panels.jsx';

export const StaffPage=({accountId})=><StaffDashboard accountId={accountId} Avatar={UserAvatar} renderPanel={tab=>({discovery:<StaffDiscoveryApplications/>,bots:<StaffBotVerifications/>,updates:<StaffCommunityUpdates/>,status:<StaffStatusPanel/>,desktop:<StaffDesktopReleases/>})[tab]}/>;
