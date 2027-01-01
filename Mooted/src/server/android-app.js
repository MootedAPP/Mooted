// Android opens mooted.app full screen, and lets the Mooted app show its notifications, only if the website names the app and the
// certificate it is signed with. Both are public. A Google Play release adds Google's own certificate to the list.
export const ANDROID_APP={package_name:'app.mooted.android',sha256_cert_fingerprints:['05:B7:4A:86:8C:EE:40:01:FB:9D:D4:5F:02:4E:3A:C6:28:F3:49:A4:7B:C5:8B:11:42:58:6B:55:FA:EA:50:1B']};
export function installAndroidAppLink(app){
 const links=[{relation:['delegate_permission/common.handle_all_urls'],target:{namespace:'android_app',...ANDROID_APP}}];
 app.get('/.well-known/assetlinks.json',(req,res)=>res.set('Cache-Control','public, max-age=3600').json(links));
}
