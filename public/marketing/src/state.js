export const KEY='marketing-os.projects.v1';
export const initialProjects=()=>[{id:'tarot-muun',name:'TAROT MUUN',description:'Приложение · Колода · Сообщество',status:'active',image:'./assets/tarot-muun.webp',website:'https://tarot-muun.vercel.app/',niche:'Таро, астрология, самопознание',audience:'',goal:'Развитие приложения и сообщества',positioning:'',competitors:'',notes:'',documents:[],metrics:{growth:'',conversion:'',reach:''},insights:{works:'',improve:'',recommendation:''}}];
export function loadProjects(storage){try{const raw=storage.getItem(KEY);if(raw){const data=JSON.parse(raw);if(Array.isArray(data))return data;}}catch{}
  // Preserve work saved against the original sample before a passport was created.
  try {
    for(const key of ['marketing-os.today.v1','marketing-os.research.v1']){
      if(JSON.parse(storage.getItem(key)||'{}')?.['tarot-muun'])return initialProjects();
    }
  }catch{}
  return [];}
export function saveProjects(storage,projects){storage.setItem(KEY,JSON.stringify(projects));}
export function filterProjects(projects,query){const q=query.trim().toLocaleLowerCase('ru');return projects.filter(p=>[p.name,p.description,p.niche].some(v=>String(v||'').toLocaleLowerCase('ru').includes(q)));}
export function newProject(id){return {id,name:'',description:'',status:'active',image:'',website:'',niche:'',audience:'',goal:'',positioning:'',competitors:'',notes:'',documents:[],metrics:{growth:'',conversion:'',reach:''},insights:{works:'',improve:'',recommendation:''}};}
