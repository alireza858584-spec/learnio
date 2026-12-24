/* Accessible, real-data views. All untrusted strings are text nodes. */
const platform = (()=>{
    const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
    const request=(path,method='GET',body)=>apiRequest('/api/platform'+path,{method,...(body===undefined?{}:{body:JSON.stringify(body)})});
    const card=(root,title)=>{const n=el('div',undefined,'card');n.append(el('h2',title));root.append(n);return n;};
    const btn=(root,title,action)=>{const b=el('button',title,'btn secondary');b.type='button';b.style.margin='6px';b.addEventListener('click',async()=>{b.disabled=true;try{await action();}catch(e){notify(e.message);}finally{b.disabled=false;}});root.append(b);return b;};
    function field(form,label,type='text',value='') {const l=el('label',label);l.style.display='block';l.style.margin='8px 0';const n=el(type==='textarea'?'textarea':type==='select'?'select':'input');if(type!=='textarea'&&type!=='select')n.type=type;n.value=value;n.required=true;n.style.width='100%';n.style.display='block';l.append(n);form.append(l);return n;}
    function select(root,label,options,value){const n=field(root,label,'select');for(const option of options){const o=el('option',option);o.value=option;n.append(o);}n.value=value||options[0];return n;}
    function info(root,text){root.append(el('p',text,'muted small'));}
    function themeMockup(name,value){
        const box=el('div',undefined,'theme-preview');box.dataset.themePreview=value;box.setAttribute('role','img');box.setAttribute('aria-label','Preview of the '+name+' colors');
        const side=el('div',undefined,'tp-sidebar');for(let i=0;i<4;i++)side.append(el('span',undefined,'tp-dot'));
        const main=el('div',undefined,'tp-main');main.append(el('div',undefined,'tp-hero'));
        const inner=el('div',undefined,'tp-card');const line=el('div',undefined,'tp-line');line.style.width='55%';inner.append(line,el('div',undefined,'tp-btn'));
        const bar=el('div',undefined,'tp-progress');bar.append(el('span'));inner.append(bar);main.append(inner);box.append(side,main);return box;
    }
    const rootFor=id=>document.getElementById(id+'Content');
    const giftArt=g=>{const wrap=el('span',undefined,'gift-emoji gift-svg');if(g.art)wrap.innerHTML=g.art;else wrap.textContent=g.emoji;return wrap;};
    function updateXp(xp){if(!currentUser)return;currentUser.xp=Number(xp)||0;const xpEl=document.getElementById('xp');if(xpEl)xpEl.textContent=Number(xp||0).toLocaleString()+' XP';}
    function receivedGiftCard(d,r,featuredControls,onChange){
        const g=d.gifts.find(x=>x.id===r.giftId);if(!g)return null;
        const c=el('div',undefined,'gift-card');
        const art=el('div',undefined,'gift-art anim-'+g.animation);if(g.bg)art.style.background=g.bg;art.append(giftArt(g));c.append(art);
        c.append(el('h3',g.name));c.append(el('div',g.franchise,'gift-franchise'));
        info(c,`${currentUser&&r.senderId===currentUser.id?'From you':'From '+r.senderName} · ${r.createdAt}`);
        if(r.message)c.append(el('p',r.message,'gift-message'));
        if(r.featured)c.append(el('div','Shown on profile','gift-featured'));
        if(featuredControls){btn(c,r.featured?'Hide from profile':'Show on profile',async()=>{await onChange(r.id);});}
        return c;
    }
    function sendGiftCard(d,g,rootId){
        const c=el('div',undefined,'gift-card');
        const art=el('div',undefined,'gift-art anim-'+g.animation);if(g.bg)art.style.background=g.bg;art.append(giftArt(g));c.append(art);
        c.append(el('h3',g.name));c.append(el('div',g.franchise,'gift-franchise'));
        info(c,g.description);c.append(el('div',g.priceXp+' XP','gift-price'));
        const affordable=d.xp>=g.priceXp;
        const send=async(to,text,label)=>{if(!to){notify('Enter the recipient email.');return;}if(!window.confirm(`${label} ${g.name} for ${g.priceXp} XP?`))return;const res=await request('/gifts/'+g.id+'/send','POST',{email:to,message:text});updateXp(res.xp);notify(label==='Buy'?'Gift added to your collection.':'Gift sent!');await view(rootId);};
        const self=btn(c,'Buy for myself',()=>send(currentUser.email,'','Buy'));
        const det=el('details',undefined,'gift-send');det.append(el('summary','Send gift'));
        const email=field(det,'Recipient email','email');const msg=field(det,'Message (optional)','text');msg.required=false;msg.maxLength=140;
        const b=btn(det,'Send gift',()=>send(email.value.trim(),msg.value.trim(),'Send'));
        if(!affordable){self.disabled=true;b.disabled=true;info(c,'You need more XP for this gift.');}
        c.append(det);
        return c;
    }
    async function view(id){const root=rootFor(id);if(!root||!currentUser)return;const userId=currentUser.id;root.replaceChildren(el('p','Loading…','muted'));try{
        const content=document.createDocumentFragment();
        if(id==='rewards'){
            const d=await request('/rewards');
            const head=card(content,'Your XP');info(head,`${d.xp} XP available · Level ${d.level}`);info(head,'Earn XP by completing lessons and exercises. Spend it on themes and titles. Spending XP never lowers your level.');
            const lv=await request('/levels');
            const lvCard=card(content,'Level rewards');
            info(lvCard,`Level ${lv.progress.level} · ${lv.lifetimeXp.toLocaleString()} lifetime XP · ${lv.progress.xpNeeded.toLocaleString()} XP to Level ${lv.progress.level+1}${lv.boost?` · ⚡ ${lv.boost.multiplier}× XP boost active until ${new Date(lv.boost.expiresAt).toLocaleString()}`:''}`);
            const lvBar=el('progress');lvBar.max=100;lvBar.value=lv.progress.percent;lvBar.setAttribute('aria-label','Progress to next level');lvCard.append(lvBar);
            info(lvCard,'Every level up grants a timed XP multiplier. Active boosts stack to the strongest multiplier and longest time.');
            for(const r of lv.rewards){const row=el('div',undefined,'profile-title-row');row.append(el('strong','Level '+r.level));row.append(el('span',`${r.thresholdXp.toLocaleString()} XP · ${r.label}`,'muted small'));lvCard.append(row);}
            const previewing=getThemePreview();
            const groups=[['theme','Themes'],['title','Profile titles']];
            for(const [type,label] of groups){
                const items=d.rewards.filter(x=>x.type===type);
                if(!items.length)continue;
                const heading=el('h2',label+' ('+items.length+')');heading.style.margin='18px 0 8px';content.append(heading);
                for(const r of items){const c=card(content,r.name+(r.owned?' ✓':''));info(c,r.description);if(r.type==='theme')c.append(themeMockup(r.name,r.value));if(r.owned){const state=el('p',r.equipped?'Equipped':'Owned','small muted');c.append(state);btn(c,r.equipped?'Unequip':'Equip',async()=>{const res=await request('/rewards/'+r.id+'/equip','POST');applyRewardState(res);notify(r.equipped?'Unequipped.':'Equipped.');await view(id);});}else{const b=btn(c,`Redeem · ${r.cost} XP`,async()=>{if(!window.confirm(`Spend ${r.cost} XP on ${r.name}?`))return;const res=await request('/rewards/'+r.id+'/redeem','POST');applyRewardState(res);notify('Reward unlocked!');await view(id);});if(d.xp<r.cost){b.disabled=true;info(c,'You need more XP for this reward.');}}if(r.type==='theme'){const active=previewing===r.value;const pb=btn(c,active?'Previewing…':'Preview',async()=>{if(getThemePreview()===r.value){stopThemePreview();}else{startThemePreview(r.value,r.name);}await view(id);});if(active)pb.disabled=true;}}
            }
            const gd=await request('/gifts');
            const giftsHeading=el('h2','Gifts ('+gd.gifts.length+')');giftsHeading.style.margin='18px 0 8px';content.append(giftsHeading);
            content.append(el('p','Collectible gifts are part of Rewards. Spend XP on a gift for yourself or a friend.','muted small'));
            const ghead=card(content,'Your gift collection');info(ghead,`${gd.xp} XP available · ${gd.sentCount} gifts sent`);
            if(!gd.received.length)info(ghead,'No gifts yet. Open the gift shop to buy one for yourself or send one to a friend.');
            else{const mine=el('div',undefined,'gifts-grid');for(const r of gd.received){const c=receivedGiftCard(gd,r,false);if(c)mine.append(c);}ghead.append(mine);}
            btn(ghead,'Open gift shop',async()=>{go('gifts');});
        } else if(id==='premium'){
            const d=await request('/premium'),t=await request('/tutor');const m=d.membership||{};const price=Number(d.priceToman||189000).toLocaleString('en-US');
            const plan=el('div',undefined,'premium-card');plan.append(el('div','PREMIUM','tag'));plan.append(el('h2','Learnio Premium'));
            const p=el('div',undefined,'premium-price');p.textContent=price+' toman';plan.append(p);
            info(plan,`Subscription length: ${d.days||30} days`);
            info(plan,'Card number for payment: 5859831181410316');
            const list=el('ul',undefined,'premium-features');for(const f of ['Full access to AI Tutor','Up to 100 AI replies per day','Programming answers from your AI tutor'])list.append(el('li',f));plan.append(list);
            const status=el('p',undefined,'premium-status');
            if(m.plan==='premium'){
                status.textContent='Your Premium subscription is active'+(m.expiresAt?' until '+new Date(m.expiresAt).toLocaleString():'')+'.';
                plan.append(status);
            } else if(d.latestRequest&&d.latestRequest.status==='pending'){
                status.textContent='Your purchase request is registered and waiting for administrator approval. We will contact you to arrange payment.';
                plan.append(status);
            } else {
                if(d.latestRequest&&d.latestRequest.status==='rejected')info(plan,'Your previous request was rejected. You can send a new request.');
                status.textContent='Online payment is not connected yet. When you send a request, an administrator contacts you to arrange payment and activates the subscription.';
                plan.append(status);
                btn(plan,'Buy Premium',async()=>{if(!window.confirm(`Send a Premium subscription request for ${price} toman?`))return;await request('/premium/request','POST',{});notify('Purchase request sent.');await view(id);});
            }
            content.append(plan);
            const plan2=el('div',undefined,'premium-card');plan2.append(el('div','PREMIUM','tag'));plan2.append(el('h2','Learnio Premium — 3 months'));
            const p2=el('div',undefined,'premium-price');p2.textContent='550,000 toman';plan2.append(p2);
            info(plan2,'Subscription length: 90 days');
            info(plan2,'Card number for payment: 5859831181410316');
            const list2=el('ul',undefined,'premium-features');for(const f of ['Full access to AI Tutor','Up to 100 AI replies per day','Programming answers from your AI tutor'])list2.append(el('li',f));plan2.append(list2);
            const status2=el('p',undefined,'premium-status');
            if(m.plan==='premium'){
                status2.textContent='Your Premium subscription is active'+(m.expiresAt?' until '+new Date(m.expiresAt).toLocaleString():'')+'.';
                plan2.append(status2);
            } else if(d.latestRequest&&d.latestRequest.status==='pending'){
                status2.textContent='Your purchase request is registered and waiting for administrator approval.';
                plan2.append(status2);
            } else {
                if(d.latestRequest&&d.latestRequest.status==='rejected')info(plan2,'Your previous request was rejected. You can send a new request.');
                btn(plan2,'Buy Premium (3 months)',async()=>{if(!window.confirm('Send a Premium subscription request for 550,000 toman?'))return;await request('/premium/request','POST',{days:90});notify('Purchase request sent.');await view(id);});
            }
            content.append(plan2);
            const how=card(content,'How activation works');
            info(how,'1. Press Buy Premium to register your request.');
            info(how,'2. An administrator contacts you to arrange payment.');
            info(how,'3. After administrator approval, Premium is active for 30 days.');
            const tutorPrice=Number(t.priceToman||50000).toLocaleString('en-US');
            const tutor=el('div',undefined,'premium-card');tutor.append(el('div','TUTOR ROLE','tag'));tutor.append(el('h2','Become a Tutor'));
            const tp=el('div',undefined,'premium-price');tp.textContent=tutorPrice+' toman';tutor.append(tp);
            info(tutor,'One-time payment that changes your role from Student to Tutor (instructor). Tutors can create classrooms and teach courses.');
            info(tutor,'Card number for payment: 5859831181410316');
            const tstatus=el('p',undefined,'premium-status');
            if(t.role!=='student'){
                tstatus.textContent='Your role is already '+t.role.charAt(0).toUpperCase()+t.role.slice(1)+'.';
                tutor.append(tstatus);
            } else if(t.latestRequest&&t.latestRequest.status==='pending'){
                tstatus.textContent='Your Tutor upgrade request is registered and waiting for administrator approval. We will contact you to arrange payment.';
                tutor.append(tstatus);
            } else {
                if(t.latestRequest&&t.latestRequest.status==='rejected')info(tutor,'Your previous Tutor request was rejected. You can send a new request.');
                tstatus.textContent='Send a request. An administrator contacts you to arrange payment. After approval your role changes to Tutor. Sign in again to see the Instructor panel.';
                tutor.append(tstatus);
                btn(tutor,'Become a Tutor',async()=>{if(!window.confirm(`Send a Tutor upgrade request for ${tutorPrice} toman?`))return;await request('/tutor/request','POST',{});notify('Tutor upgrade request sent.');await view(id);});
            }
            content.append(tutor);
        } else if(id==='achievements'){
            const d=await request('/learning');const c=card(content,'Learning progress');info(c,`${d.xp} XP · Level ${d.level} · ${d.streak} day streak (UTC) · ${d.completedExercises} completed exercises`);for(const a of d.achievements){const x=card(content,a.title);info(x,a.description);info(x,a.unlocked?'Unlocked · '+a.unlockedAt+' UTC':'Locked · '+a.progress+' / '+a.target);const bar=el('progress');bar.max=a.target;bar.value=a.progress;bar.setAttribute('aria-label',a.title+' progress');x.append(bar);}
        } else if(id==='projects'){
            const d=await request('/projects');
            info(content,'Projects are real build tasks. Each project unlocks automatically when you complete its lesson.');
            if(!d.projects.length)info(content,'No projects are available yet.');
            for(const p of d.projects){const c=card(content,p.title+(p.completed_at?' ✓':''));info(c,`${p.course_title} · ${p.difficulty} · ${p.language}`);info(c,p.description);if(p.prerequisite_lesson)info(c,'Unlocks after lesson: '+p.prerequisite_lesson);info(c,p.completed_at?'Completed':`Reward: ${p.xp_reward} XP`);if(p.unlocked){btn(c,'Open project',async()=>{go('exercise',{exerciseId:p.id});});}else{info(c,'Locked — complete the lesson first.');}}
        } else if(id==='gifts'){
            const d=await request('/gifts');
            const head=card(content,'Your gifts');info(head,`${d.xp} XP available · ${d.sentCount} gifts sent`);info(head,'Gift prices use XP. Every gift animates in your collection.');
            const mine=el('div',undefined,'gifts-grid');
            for(const r of d.received){const c=receivedGiftCard(d,r,true,async entryId=>{const res=await request('/gifts/received/'+encodeURIComponent(entryId)+'/feature','POST');updateXp(res.xp);notify('Profile showcase updated.');await view(id);});if(c)mine.append(c);}
            if(!d.received.length)info(head,'No gifts yet. Ask a classmate to send you one, or buy one for yourself in the gift shop.');
            else head.append(mine);
            const catalog=card(content,'Gift shop');info(catalog,'Choose a gift. Send it to another learner by email, or buy it for yourself.');
            const filters=el('div',undefined,'gift-filters');
            const cat=field(filters,'Category','select');for(const c of ['All categories',...(d.categories||[])]){const o=el('option',c);o.value=c;cat.append(o);}cat.required=false;
            const search=field(filters,'Search gift or franchise','text');search.required=false;search.placeholder='Search…';
            catalog.append(filters);
            const list=el('div');catalog.append(list);
            const render=()=>{list.replaceChildren();const q=search.value.trim().toLowerCase();let count=0;
                for(const category of (d.categories||[])){
                    if(cat.value!=='All categories'&&cat.value!==category)continue;
                    const inCat=d.gifts.filter(g=>g.category===category&&(!q||g.name.toLowerCase().includes(q)||g.franchise.toLowerCase().includes(q)));
                    if(!inCat.length)continue;count+=inCat.length;
                    const catHead=el('h2',category+' ('+inCat.length+')');catHead.style.margin='18px 0 8px';list.append(catHead);
                    for(const fr of [...new Set(inCat.map(g=>g.franchise))]){
                        const items=inCat.filter(g=>g.franchise===fr);
                        const frHead=el('h3',fr+' ('+items.length+')');frHead.style.margin='14px 0 8px';list.append(frHead);
                        const grid=el('div',undefined,'gifts-grid');for(const g of items)grid.append(sendGiftCard(d,g,id));list.append(grid);
                    }
                }
                if(!count)list.append(el('p','No gifts match your search.','muted'));
            };
            cat.addEventListener('change',render);search.addEventListener('input',render);render();
        } else if(id==='profile'){
            const targetId=window.__profileTargetId;
            const profilePath=targetId?('/users/'+encodeURIComponent(targetId)+'/profile'):('/profile');
            const p=await request(profilePath);
            const rw=(targetId||p.user.role!=='student')?{rewards:[],activeTitle:p.user.active_title}:await request('/rewards');
            const gd=(targetId||p.user.role!=='student')?{received:[]}:(await request('/gifts'));
            const u=p.user,t=p.tutor;
            const hero=el('div',undefined,'profile-hero');
            const av=el('div',(u.name||'L').trim().charAt(0).toUpperCase()||'L','profile-avatar');hero.append(av);
            const meta=el('div');meta.append(el('h2',u.name));info(meta,`${u.email} · ${u.role.charAt(0).toUpperCase()+u.role.slice(1)}`);if(u.role==='student')info(meta,`${Number(u.xp||0).toLocaleString()} XP · Level ${u.level||1}`);if(rw.activeTitle)meta.append(el('div','Title: '+rw.activeTitle,'title-badge'));hero.append(meta);content.append(hero);
            if(targetId){
                if(p.ownedTitles && p.ownedTitles.length){const tc=card(content,'Titles');for(const t of p.ownedTitles)tc.append(el('div',t,'title-badge'));}
                else {const tc=card(content,'Titles');info(tc,'No titles owned.');}
                const ac=card(content,'Achievements');const unlocked=(p.achievements||[]).filter(a=>a.unlocked);if(!unlocked.length)info(ac,'No achievements unlocked yet.');else for(const a of unlocked){const row=el('div',undefined,'profile-title-row');row.append(el('strong',a.title));info(row,a.description);ac.append(row);}
                if(p.gifts && p.gifts.length){const gc=card(content,'Featured gifts');const grid=el('div',undefined,'gifts-grid');for(const r of p.gifts){const c=el('div',undefined,'gift-card');const art=el('div',undefined,'gift-art');if(r.gift&&r.gift.bg)art.style.background=r.gift.bg;c.append(art);c.append(el('h3',r.gift?r.gift.name:r.giftId));if(r.gift&&r.gift.franchise)c.append(el('div',r.gift.franchise,'gift-franchise'));info(c,`From ${r.senderName} · ${r.createdAt}`);if(r.message)c.append(el('p',r.message,'gift-message'));grid.append(c);}gc.append(grid);}
            }
            if(!targetId){btn(hero,'Edit name and settings',async()=>{go('settings');});}
            if(!targetId && u.role==='student'){const tutorCard=card(content,'Become a Tutor');info(tutorCard,`${Number(t.priceToman||50000).toLocaleString()} toman one-time upgrade from Student to Tutor.`);info(tutorCard,t.latestRequest&&t.latestRequest.status==='pending'?'Your Tutor request is waiting for administrator approval.':'Buy a Tutor role from the Premium page.');btn(tutorCard,'Open Premium and Tutor page',async()=>{go('premium');});}
            if(!targetId && u.role==='student'){
            const titles=card(content,'Profile title');const ownedTitles=rw.rewards.filter(x=>x.type==='title'&&x.owned);
            info(titles,'Equip a title you own. It appears next to your name in the top bar and on your profile.');
            if(!ownedTitles.length)info(titles,'You do not own any titles yet. Buy titles in the Rewards shop.');
            for(const r of ownedTitles){const row=el('div',undefined,'profile-title-row');row.append(el('strong',r.name));btn(row,r.equipped?'Unequip':'Equip',async()=>{const res=await request('/rewards/'+r.id+'/equip','POST');applyRewardState(res);notify(r.equipped?'Title removed.':'Title equipped.');await view(id);});titles.append(row);}
            btn(titles,'Open Rewards shop',async()=>{go('rewards');});
            const showcase=card(content,'Gift showcase');info(showcase,'Choose up to 6 gifts from your collection to show on your profile.');
            const shown=gd.received.filter(x=>x.featured);const shownGrid=el('div',undefined,'gifts-grid');
            for(const r of shown){const c=receivedGiftCard(gd,r,false);if(c)shownGrid.append(c);}
            if(shown.length)showcase.append(shownGrid);else info(showcase,'No gifts are shown on your profile yet.');
            const collection=card(content,'My gift collection');info(collection,`${gd.received.length} gifts collected · ${gd.xp} XP available`);
            if(!gd.received.length)info(collection,'No gifts yet. Open the Gifts shop to buy one for yourself or receive one from a friend.');
            else{const grid=el('div',undefined,'gifts-grid');for(const r of gd.received){const c=receivedGiftCard(gd,r,true,async entryId=>{const res=await request('/gifts/received/'+encodeURIComponent(entryId)+'/feature','POST');updateXp(res.xp);notify('Profile showcase updated.');await view(id);});if(c)grid.append(c);}collection.append(grid);}
            btn(collection,'Open Gifts shop',async()=>{go('gifts');});
            }
        } else if(id==='friends'){
            const d=await request('/friends');
            const searchCard=card(content,'Find a friend');
            const emailField=field(searchCard,'Friend email','email');emailField.required=false;emailField.placeholder='friend@example.com';
            btn(searchCard,'Send request',async()=>{if(!emailField.value.trim())return;const r=await request('/friends/request','POST',{email:emailField.value.trim()});notify(r.accepted?'You are now friends!':r.alreadyFriends?'Already friends.': 'Request sent.');emailField.value='';await view(id);});
            const incomingCard=card(content,'Incoming requests ('+d.incoming.length+')');
            if(!d.incoming.length)info(incomingCard,'No incoming requests.');
            for(const r of d.incoming){const row=el('div',undefined,'profile-title-row');row.append(el('strong',r.name));info(row,`${r.email} · Level ${r.level||1} · ${Number(r.xp||0).toLocaleString()} XP`);const a=btn(row,'Accept',async()=>{await request('/friends/'+r.request_id+'/accept','POST');notify('Friend added.');await view(id);});const de=btn(row,'Decline',async()=>{await request('/friends/'+r.request_id+'/decline','POST');notify('Request declined.');await view(id);});incomingCard.append(row);}
            const outgoingCard=card(content,'Sent requests ('+d.outgoing.length+')');
            if(!d.outgoing.length)info(outgoingCard,'No pending sent requests.');
            for(const r of d.outgoing){const row=el('div',undefined,'profile-title-row');row.append(el('strong',r.name));info(row,`${r.email} · Level ${r.level||1}`);outgoingCard.append(row);}
            const friendsCard=card(content,'Your friends ('+d.friends.length+')');
            if(!d.friends.length)info(friendsCard,'No friends yet. Send a request by email.');
            const grid=el('div',undefined,'gifts-grid');
            for(const f of d.friends){const c=el('div',undefined,'card');c.append(el('h3',f.name));info(c,`${f.email} · ${f.role} · Level ${f.level||1} · ${Number(f.xp||0).toLocaleString()} XP`);if(f.active_title)c.append(el('div',f.active_title,'title-badge'));btn(c,'View profile',async()=>{go('profile',{userId:f.id});});btn(c,'Remove',async()=>{if(!window.confirm('Remove '+f.name+' from friends?'))return;await request('/friends/'+f.friendship_id,'DELETE');notify('Friend removed.');await view(id);});
            friendsCard.append(c);}
            if(d.friends.length)friendsCard.append(grid);
        } else if(id==='leaderboard'){
            const scopeSel=el('select');for(const o of ['global','friends']){const opt=el('option',o);opt.value=o;scopeSel.append(opt);}scopeSel.value='global';scopeSel.style.margin='8px 0';
            const head=card(content,'Leaderboard');head.append(scopeSel);
            const table=el('div');content.append(table);
            const load=async()=>{table.replaceChildren(el('p','Loading…','muted'));
                const d=await request('/leaderboard?scope='+scopeSel.value+'&limit=10');
                table.replaceChildren();
                if(!d.leaderboard.length){info(table,'No entries.');return;}
                for(const r of d.leaderboard){const row=el('div',undefined,'profile-title-row');row.append(el('strong','#'+r.rank+' '+r.name));row.append(el('span',`Level ${r.level} · ${r.lifetimeXp.toLocaleString()} XP lifetime${r.activeTitle?' · '+r.activeTitle:''}`,'muted small'));if(r.id===currentUser.id)row.style.fontWeight='bold';btn(row,'View profile',async()=>{go('profile',{userId:r.id});});table.append(row);}
            };
            scopeSel.addEventListener('change',load);await load();
        } else if(id==='support'){
            const isAdmin=currentUser.role==='admin';
            if(isAdmin){
                const d=await request('/admin/support-tickets');
                if(!d.tickets.length)info(content,'No support tickets.');
                for(const t of d.tickets){
                    const c=card(content,`${t.name} · ${t.email}`);
                    info(c,`${t.category} · ${t.status} · ${t.created_at} UTC`);
                    info(c,t.subject);
                    const msg=el('p',t.message,'muted small');c.append(msg);
                    if(t.receipt_data){const img=el('img');img.src=t.receipt_data;img.alt=t.receipt_name||'receipt';img.style.maxWidth='100%';img.style.maxHeight='240px';img.style.borderRadius='8px';img.style.margin='8px 0';c.append(img);}
                    if(t.admin_reply)info(c,'Reply: '+t.admin_reply);
                    if(t.status==='open'){
                        const reply=field(c,'Reply','textarea');
                        const action=select(c,'Action',['none','close','premium','tutor'],'none');
                        const days=select(c,'Premium duration (days)',['30','90'],'30');
                        btn(c,'Send reply',async()=>{if(!reply.value.trim())return;await request('/admin/support-tickets/'+t.id+'/reply','POST',{reply:reply.value.trim(),action:action.value,days:Number(days.value)});notify('Reply sent.');await view(id);});
                    }
                }
            } else {
                const form=card(content,'New support ticket');
                const subject=field(form,'Subject');
                const category=select(form,'Category',['general','premium','tutor','technical'],'general');
                const message=field(form,'Message','textarea');
                const receiptLabel=el('label','Receipt image (optional)');receiptLabel.style.display='block';receiptLabel.style.margin='8px 0';
                const receiptInput=el('input');receiptInput.type='file';receiptInput.accept='image/*';receiptInput.style.display='block';receiptLabel.append(receiptInput);form.append(receiptLabel);
                btn(form,'Send ticket',async()=>{if(!subject.value.trim()||!message.value.trim())return;let receiptName=null,receiptData=null;if(receiptInput.files&&receiptInput.files[0]){const f=receiptInput.files[0];receiptName=f.name;receiptData=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f);});}
                await request('/support/tickets','POST',{subject:subject.value.trim(),category:category.value,message:message.value.trim(),receiptName,receiptData});notify('Ticket sent.');subject.value='';message.value='';receiptInput.value='';await view(id);});
                const d=await request('/support/tickets');
                const listCard=card(content,'Your tickets ('+d.tickets.length+')');
                if(!d.tickets.length)info(listCard,'No tickets yet.');
                for(const t of d.tickets){
                    const c=card(listCard,t.subject);
                    info(c,`${t.category} · ${t.status} · ${t.created_at} UTC`);
                    const msg=el('p',t.message,'muted small');c.append(msg);
                    if(t.receipt_data){const img=el('img');img.src=t.receipt_data;img.alt=t.receipt_name||'receipt';img.style.maxWidth='100%';img.style.maxHeight='200px';img.style.borderRadius='8px';img.style.margin='8px 0';c.append(img);}
                    if(t.admin_reply)info(c,'Admin reply: '+t.admin_reply);
                }
            }
        } else if(id==='assignments'){
            const join=card(content,'Join a classroom');const code=field(join,'Enrollment code');btn(join,'Join',async()=>{await request('/classrooms/join','POST',{code:code.value.trim()});notify('Classroom joined.');await view(id);});
            const tabs=el('div',undefined,'assignment-tabs');const t1=el('button','Instructor assignments','btn secondary');const t2=el('button','Site exercises','btn secondary');tabs.append(t1,t2);content.append(tabs);
            const pane=el('div');content.append(pane);
            const showInstructor=async()=>{pane.replaceChildren(el('p','Loading…','muted'));try{const d=await request('/assignments');pane.replaceChildren();if(!d.assignments.length)info(pane,'No instructor assignments yet.');for(const a of d.assignments){const c=card(pane,a.title);info(c,`${a.classroom} · Due ${new Date(a.due_at).toLocaleString()} · Best score ${a.bestScore??'—'}`);info(c,a.description);if(a.feedback)info(c,'Instructor feedback: '+a.feedback);const code=field(c,(a.language==='javascript'?'JavaScript':'Python')+' solution','textarea',a.starter_code||'');code.className='code';btn(c,'Submit assignment',async()=>{const r=await request('/assignments/'+encodeURIComponent(a.id)+'/submit','POST',{code:code.value});notify(`${r.status}: ${r.score}%`);await showInstructor();});}}catch(e){pane.replaceChildren(el('p',e.message||'Could not load assignments.','muted'));}};
            const showSite=async()=>{pane.replaceChildren(el('p','Loading…','muted'));try{const d=await request('/projects');pane.replaceChildren();info(pane,'Site exercises are open tasks from published courses.');if(!d.projects.length)info(pane,'No site exercises available yet.');for(const p of d.projects){const c=card(pane,p.title+(p.completed_at?' ✓':''));info(c,`${p.course_title} · ${p.difficulty} · ${p.language}`);info(c,p.description);if(p.prerequisite_lesson)info(c,'Unlocks after lesson: '+p.prerequisite_lesson);info(c,p.completed_at?'Completed':`Reward: ${p.xp_reward} XP`);if(p.unlocked){btn(c,'Open exercise',async()=>{go('exercise',{exerciseId:p.id});});}else{info(c,'Locked — complete the lesson first.');}}}catch(e){pane.replaceChildren(el('p',e.message||'Could not load site exercises.','muted'));}};
            t1.addEventListener('click',async()=>{t1.disabled=true;t2.disabled=false;await showInstructor();});
            t2.addEventListener('click',async()=>{t2.disabled=true;t1.disabled=false;await showSite();});
            t1.disabled=true;t2.disabled=false;await showInstructor();
        } else if(id==='notifications'){
            const d=await request('/notifications');if(!d.notifications.length)info(content,'No notifications.');for(const n of d.notifications){const c=card(content,n.message);info(c,n.created_at+(n.read_at?' · Read':''));if(!n.read_at)btn(c,'Mark read',async()=>{await request('/notifications/'+n.id+'/read','POST');await view(id);});}
        } else if(id==='instructor'){
            const create=card(content,'Create classroom');const title=field(create,'Classroom name');btn(create,'Create',async()=>{await request('/classrooms','POST',{title:title.value});await view(id);});
            const d=await request('/classrooms');for(const cl of d.classrooms){const c=card(content,cl.title);info(c,`${cl.studentCount} students · ${cl.assignmentCount} assignments · Enrollment code: ${cl.join_code}`);togglePanel(c,'Manage classroom','Hide classroom',panel=>manageClass(panel,cl.id));}
        } else if(id==='adminDashboard'){
            const d=await request('/admin/overview');
            const stats=el('div',undefined,'grid stats');content.append(stats);
            const stat=(label,value,hint)=>{const c=el('div',undefined,'card');c.append(el('div',label,'stat-label'));c.append(el('div',value,'stat-value'));if(hint)c.append(el('div',hint,'small muted'));stats.append(c);};
            const roles=d.usersByRole||{};
            stat('TOTAL USERS',Number(d.users||0).toLocaleString(),`${roles.student||0} students · ${roles.instructor||0} tutors · ${roles.admin||0} admins${d.disabledUsers?' · '+d.disabledUsers+' disabled':''}`);
            stat('PENDING REQUESTS',(Number(d.pendingPremium||0)+Number(d.pendingTutor||0)).toLocaleString(),`${d.pendingPremium||0} Premium · ${d.pendingTutor||0} Tutor`);
            stat('OPEN SUPPORT TICKETS',Number(d.openTickets||0).toLocaleString(),'Waiting for an admin reply');
            stat('CONTENT',`${Number(d.courses||0)} courses`,`${Number(d.classrooms||0)} classrooms · ${Number(d.submissions||0)+Number(d.assignmentSubmissions||0)} submissions`);
            const aiCard=card(content,'Platform activity');info(aiCard,`Exercise submissions: ${d.submissions} · Assignment submissions: ${d.assignmentSubmissions||0} · AI tokens recorded: ${(d.aiUsage?.promptTokens||0)+(d.aiUsage?.completionTokens||0)}`);
            const recent=card(content,'Recent users');
            if(!(d.recentUsers||[]).length)info(recent,'No users yet.');else for(const u of d.recentUsers){const row=el('div',undefined,'profile-title-row');row.append(el('strong',u.name));row.append(el('span',`${u.email} · ${u.role}${u.account_status==='disabled'?' · disabled':''} · ${u.created_at} UTC`,'muted small'));recent.append(row);}
            btn(recent,'Open admin panel',async()=>{go('admin');});
            const reqs=await request('/admin/subscription-requests');
            const rc=card(content,'Pending Premium purchase requests');const pendingP=reqs.requests.filter(r=>r.status==='pending');
            if(!pendingP.length)info(rc,'No pending Premium requests.');
            for(const r of pendingP){const x=card(rc,`${r.name} · ${r.email}`);info(x,`${Number(r.price_toman).toLocaleString()} toman · ${r.days||30} days · ${r.created_at} UTC`);btn(x,'Approve · Premium '+(r.days||30)+' days',async()=>{if(!window.confirm(`Approve Premium (${r.days||30} days) for ${r.email}?`))return;await request('/admin/subscription-requests/'+r.id+'/approve','POST');notify('Premium activated.');await view(id);});btn(x,'Reject',async()=>{if(!window.confirm(`Reject the request from ${r.email}?`))return;await request('/admin/subscription-requests/'+r.id+'/reject','POST');notify('Request rejected.');await view(id);});}
            const tutorReqs=await request('/admin/tutor-requests');const tc=card(content,'Pending Tutor upgrade requests');const pendingT=tutorReqs.requests.filter(r=>r.status==='pending');
            if(!pendingT.length)info(tc,'No pending Tutor requests.');
            for(const r of pendingT){const x=card(tc,`${r.name} · ${r.email}`);info(x,`${Number(r.price_toman).toLocaleString()} toman · ${r.created_at} UTC`);btn(x,'Approve · make Tutor',async()=>{if(!window.confirm(`Change ${r.email} from Student to Tutor?`))return;await request('/admin/tutor-requests/'+r.id+'/approve','POST');notify('Tutor role activated.');await view(id);});btn(x,'Reject',async()=>{if(!window.confirm(`Reject the Tutor request from ${r.email}?`))return;await request('/admin/tutor-requests/'+r.id+'/reject','POST');notify('Tutor request rejected.');await view(id);});}
            const tickets=await request('/admin/support-tickets');const tk=card(content,'Open support tickets');const openTickets=tickets.tickets.filter(t=>t.status==='open');
            if(!openTickets.length)info(tk,'No open support tickets.');
            for(const t of openTickets){info(tk,`${t.name} · ${t.email} · ${t.category} · ${t.created_at} UTC`);info(tk,t.subject);}
            btn(tk,'Open support inbox',async()=>{go('support');});
        } else if(id==='admin'){
            const d=await request('/admin/overview');const c=card(content,'Platform statistics');info(c,`${d.users} users · ${d.courses} courses · ${d.classrooms} classrooms · ${d.submissions} submissions`);info(c,`AI tokens recorded: ${d.aiUsage.promptTokens+d.aiUsage.completionTokens}`);for(const a of d.audit)info(c,`${a.created_at} · ${a.action} · ${a.target_id}`);
            const reqs=await request('/admin/subscription-requests');const rc=card(content,'Premium purchase requests');if(!reqs.requests.length)info(rc,'No purchase requests.');
            for(const r of reqs.requests){const x=card(rc,`${r.name} · ${r.email}`);info(x,`${r.status} · ${Number(r.price_toman).toLocaleString()} toman · ${r.days||30} days · ${r.created_at} UTC`);if(r.status==='pending'){btn(x,'Approve · Premium '+(r.days||30)+' days',async()=>{if(!window.confirm(`Approve Premium (${r.days||30} days) for ${r.email}?`))return;await request('/admin/subscription-requests/'+r.id+'/approve','POST');notify('Premium activated.');await view(id);});btn(x,'Reject',async()=>{if(!window.confirm(`Reject the request from ${r.email}?`))return;await request('/admin/subscription-requests/'+r.id+'/reject','POST');notify('Request rejected.');await view(id);});}}
            const tutorReqs=await request('/admin/tutor-requests');const tc=card(content,'Tutor upgrade requests');if(!tutorReqs.requests.length)info(tc,'No Tutor requests.');
            for(const r of tutorReqs.requests){const x=card(tc,`${r.name} · ${r.email}`);info(x,`${r.status} · ${Number(r.price_toman).toLocaleString()} toman · ${r.created_at} UTC`);if(r.status==='pending'){btn(x,'Approve · make Tutor',async()=>{if(!window.confirm(`Change ${r.email} from Student to Tutor?`))return;await request('/admin/tutor-requests/'+r.id+'/approve','POST');notify('Tutor role activated.');await view(id);});btn(x,'Reject',async()=>{if(!window.confirm(`Reject the Tutor request from ${r.email}?`))return;await request('/admin/tutor-requests/'+r.id+'/reject','POST');notify('Tutor request rejected.');await view(id);});}}
            const users=card(content,'User management');let offset=0;let query='';const searchRow=el('div');const searchInput=field(searchRow,'Search users by name or email');searchInput.required=false;searchInput.placeholder='Search name or email…';btn(searchRow,'Search',async()=>{query=searchInput.value.trim();offset=0;await load();});btn(searchRow,'Clear',async()=>{searchInput.value='';query='';offset=0;await load();});users.append(searchRow);const countInfo=el('p','','muted small');users.append(countInfo);const list=el('div');users.append(list);const load=async()=>{const u=await request('/admin/users?offset='+offset+(query?'&q='+encodeURIComponent(query):''));list.replaceChildren();countInfo.textContent=`${u.total??u.users.length} user${(u.total??u.users.length)===1?'':'s'} found${query?' for "'+query+'"':''}`;for(const user of u.users){const x=card(list,user.name+' · '+user.email);const r=select(x,'Role',['student','instructor','admin'],user.role);const s=select(x,'Status',['active','disabled'],user.account_status);btn(x,'Save',async()=>{await request('/admin/users/'+user.id,'PATCH',{role:r.value,status:s.value});notify('Account updated.');});const plan=select(x,'Membership',['free','premium']);const days=field(x,'Premium duration (days)','number','30');days.min=1;days.max=365;const status=el('p','Membership not loaded','muted small');x.append(status);let loaded=false;const show=m=>{loaded=true;plan.value=m.plan;status.textContent=m.plan==='premium'?'Premium until '+new Date(m.expiresAt).toLocaleString():'Free plan';};btn(x,'Load membership',async()=>show(await request('/admin/users/'+user.id+'/membership')));btn(x,'Save membership',async()=>{if(!loaded){notify('Load membership first.');return;}if(!window.confirm('Change membership for this account?'))return;show(await request('/admin/users/'+user.id+'/membership','PUT',plan.value==='premium'?{plan:'premium',days:Number(days.value)}:{plan:'free'}));notify('Membership updated.');});}if(!u.users.length)info(list,'No users found.');};btn(users,'Previous 50',async()=>{offset=Math.max(0,offset-50);await load();});btn(users,'Next 50',async()=>{offset+=50;await load();});await load();
        } else if(id==='settings'){
            const c=card(content,'Profile');const name=field(c,'Name','text',currentUser.name);btn(c,'Save name',async()=>{const d=await apiRequest('/api/auth/profile',{method:'PATCH',body:JSON.stringify({name:name.value})});currentUser.name=d.name;notify('Profile updated.');});
            info(c,currentUser.email_verified_at?'✓ Email verified':'Email not verified');
            if(!currentUser.email_verified_at){let codeBox=null;btn(c,'Send verification code',async()=>{const r=await apiRequest('/api/auth/email/verify/request',{method:'POST',body:'{}'});notify(r.message);if(r.verified){currentUser.email_verified_at=new Date().toISOString();await view(id);return;}if(!codeBox){codeBox=el('div');const codeInput=field(codeBox,'6-digit code','text');codeInput.inputMode='numeric';codeInput.maxLength=6;codeInput.placeholder='123456';btn(codeBox,'Verify email',async()=>{const v=await apiRequest('/api/auth/email/verify/confirm-code',{method:'POST',body:JSON.stringify({code:codeInput.value.trim()})});currentUser.email_verified_at=new Date().toISOString();notify(v.message);await view(id);});c.append(codeBox);}});}
const p=card(content,'Change password');const old=field(p,'Current password','password');const next=field(p,'New password','password');btn(p,'Change password',async()=>{await apiRequest('/api/auth/password',{method:'POST',body:JSON.stringify({currentPassword:old.value,newPassword:next.value})});showAuth('Password changed. Sign in again.','login');});if(currentUser.role!=='admin'){const mm=await request('/membership');const membership=card(content,'Membership — '+(mm.plan==='premium'?'Premium':'Free'));info(membership,`AI replies today: ${mm.used} · Remaining: ${mm.remaining} · Resets at 00:00 UTC`);if(mm.expiresAt)info(membership,'Premium expires: '+new Date(mm.expiresAt).toLocaleString());for(const plan of ['free','premium']){const x=card(content,plan==='free'?'Free plan':'Premium plan');info(x,(plan==='free'?'AI Tutor and instructor AI review not included · Courses, Practice Lab, projects and progress tracking':`${mm.limits.premium} AI requests per day (Tutor and instructor review) · Courses, Practice Lab, projects and progress tracking`));info(x,plan===mm.plan?'Current plan':plan==='premium'?'Buy Premium from the Premium page.':'Available after premium expiry or administrator downgrade.');}btn(membership,'Open Premium page',async()=>{go('premium');});info(membership,'Premium purchase requests are reviewed by an administrator. Online payment is not connected yet.');}
        }
        if(currentUser?.id===userId)root.replaceChildren(content);
    }catch(e){if(currentUser?.id===userId)root.replaceChildren(el('p',e.message,'muted'));}}
    // Exactly one panel per button. Reopening preserves the form; a failed load can be retried.
    function togglePanel(root,openLabel,closeLabel,load){
        let panel;
        const button=btn(root,openLabel,async()=>{
            if(panel){panel.hidden=!panel.hidden;button.textContent=panel.hidden?openLabel:closeLabel;button.setAttribute('aria-expanded',String(!panel.hidden));return;}
            const pending=el('div');
            await load(pending);
            root.append(pending);panel=pending;
            button.textContent=closeLabel;button.setAttribute('aria-expanded','true');
        });
        button.setAttribute('aria-expanded','false');
    }
    function addAiReview(root,classId,assignmentId,submission,feedback,membership){
        const panel=el('div',undefined,'ai-review-panel');root.append(panel);
        info(panel,'Premium AI review · Local Ollama · Advisory only. The automated score is unchanged.');
        const status=el('p','Review not requested.','muted small');status.setAttribute('role','status');panel.append(status);
        const result=el('div',undefined,'ai-review-output');panel.append(result);
        let draft='';const owner=currentUser.id;
        const use=btn(panel,'Use as editable feedback',async()=>{
            if(!draft)return;
            if(feedback.value.trim()&&!window.confirm('Replace your current feedback draft?'))return;
            feedback.value=draft;feedback.focus();
        });use.hidden=true;
        const generate=btn(panel,'Generate AI review',async()=>{
            if(!window.confirm('Send this submitted code and exercise description to the local AI model for review? No grade or feedback will be changed automatically.'))return;
            status.textContent='Reviewing with Ollama…';result.textContent='';draft='';use.hidden=true;
            try{
                const d=await request(`/classrooms/${classId}/assignments/${assignmentId}/submissions/${submission.id}/ai-review`,'POST');
                if(currentUser?.id!==owner||!panel.isConnected)return;
                draft=d.feedbackDraft||'';result.textContent=d.advice;use.hidden=!draft;
                status.textContent=`AI suggestion · ${d.model} · ${d.remaining} replies remaining today. Verify before sending.${draft?'':' Draft unavailable; write feedback manually.'}`;
            }catch(e){if(currentUser?.id===owner){status.textContent=e.message;}}
        });
        if(!membership?.aiEnabled||membership.remaining===0){generate.disabled=true;status.textContent=membership?.aiEnabled?'Daily AI limit reached.':membership?'Premium membership required. Contact your administrator.':'Membership could not be loaded. Refresh to retry.';}
    }
    async function manageClass(root,classId){const d=await request('/classrooms/'+classId);const panel=card(root,'Classroom details');for(const s of d.students)info(panel,`${s.name} · ${s.passedSubmissions} passed submissions · Student ID ${s.id}`);const title=field(panel,'Assignment title');
const source=select(panel,'Assignment source',['Create my own assignment','Use an existing exercise'],'Create my own assignment');
const existingBox=el('div');panel.append(existingBox);existingBox.hidden=true;
const exerciseLabel=el('label','Existing exercise');exerciseLabel.style.display='block';exerciseLabel.style.margin='8px 0';const exercise=el('select');exercise.style.width='100%';exercise.style.display='block';exerciseLabel.append(exercise);existingBox.append(exerciseLabel);
const exercises=await request('/author/exercises').then(d=>d.exercises||[]).catch(()=>[]);
if(!exercises.length)info(existingBox,'No existing exercises available. Create your own assignment instead.');
for(const e of exercises){const o=el('option',e.id+' — '+e.title+' ('+e.course_title+')');o.value=e.id;exercise.append(o);}
const customBox=el('div');panel.append(customBox);
const description=field(customBox,'Problem statement','textarea');
const functionName=field(customBox,'Function name');functionName.placeholder='e.g. solve';
const language=select(customBox,'Language',['python','javascript'],'python');
const starterCode=field(customBox,'Starter code (optional)','textarea');starterCode.required=false;starterCode.className='code';starterCode.style.height='140px';
const casesBox=el('div');customBox.append(casesBox);
info(casesBox,'Test cases. Arguments are a JSON list, for example [2, 3]. Expected result is JSON, for example 5 or "hello".');
const rows=[];
const addCase=()=>{const row=el('div',undefined,'card');row.style.padding='10px';const args=el('input');args.type='text';args.placeholder='Arguments JSON, e.g. [2, 3]';args.style.width='100%';args.style.marginBottom='6px';const expected=el('input');expected.type='text';expected.placeholder='Expected JSON, e.g. 5';expected.style.width='100%';expected.style.marginBottom='6px';const hiddenLabel=el('label','Hidden test ');const hidden=el('input');hidden.type='checkbox';hiddenLabel.append(hidden);const remove=el('button','Remove','btn secondary');remove.type='button';remove.addEventListener('click',()=>{row.remove();const i=rows.indexOf(row);if(i>=0)rows.splice(i,1);});row.append(args,expected,hiddenLabel,remove);casesBox.append(row);rows.push(row);return row;};
addCase();
const addCaseButton=el('button','Add test case','btn secondary');addCaseButton.type='button';addCaseButton.style.margin='6px';addCaseButton.addEventListener('click',()=>{addCase();});casesBox.append(addCaseButton);
const syncSource=()=>{const own=source.value==='Create my own assignment';customBox.hidden=!own;existingBox.hidden=own;};source.addEventListener('change',syncSource);syncSource();
const due=field(panel,'Deadline','datetime-local');
btn(panel,'Create assignment',async()=>{if(!title.value.trim()){notify('Set an assignment title.');return;}if(!due.value){notify('Set a deadline.');return;}const dueAt=new Date(due.value).toISOString();const own=source.value==='Create my own assignment';let payload;if(own){if(!description.value.trim()){notify('Write the problem statement.');return;}if(!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(functionName.value.trim())){notify('Enter a valid function name (letters, digits, underscore).');return;}const testCases=[];for(const row of rows){const inputs=row.querySelectorAll('input');const argsText=inputs[0].value.trim(),expectedText=inputs[1].value.trim(),hidden=inputs[2].checked;if(!argsText||!expectedText){notify('Fill arguments and expected result for every test case.');return;}try{const args=JSON.parse(argsText),expected=JSON.parse(expectedText);if(!Array.isArray(args))throw new Error('Arguments must be a JSON list.');testCases.push({args,expected,hidden});}catch(err){notify('Invalid test case JSON: '+err.message);return;}}if(!testCases.length){notify('Add at least one test case.');return;}payload={title:title.value.trim(),dueAt,custom:{description:description.value.trim(),functionName:functionName.value.trim(),language:language.value,starterCode:starterCode.value,testCases}};}else{if(!exercise.value){notify('Select an exercise.');return;}payload={title:title.value.trim(),dueAt,exerciseId:exercise.value};}try{await request('/classrooms/'+classId+'/assignments','POST',payload);notify('Assignment created.');root.replaceChildren();await manageClass(root,classId);}catch(e){notify(e.message||'Failed to create assignment.');}});for(const a of d.assignments){const x=card(panel,a.title);info(x,new Date(a.due_at).toLocaleString());togglePanel(x,'Review submissions','Hide submissions',async root=>{const data=await request(`/classrooms/${classId}/assignments/${a.id}/submissions`);const list=card(root,'Submissions');if(!data.submissions.length)info(list,'No submissions.');let membership=null;if(data.submissions.length){try{membership=await request('/membership');}catch{}}for(const s of data.submissions){const item=card(list,`${s.name} · ${s.status} · ${s.score}%`);item.append(el('pre',s.source_code));const feedback=field(item,'Feedback','textarea');if(s.status!=='running'&&!s.infrastructure_error)addAiReview(item,classId,a.id,s,feedback,membership);btn(item,'Send feedback',async()=>{await request(`/classrooms/${classId}/assignments/${a.id}/feedback`,'PUT',{studentId:s.student_id,feedback:feedback.value});notify('Feedback saved.');});}});}}
    return {view};
})();
