use candid::{CandidType, Principal, Nat};
use ic_cdk::api::time;
use ic_cdk_macros::{init, query, update};
use ic_cdk::call;
use ic_cdk_macros::post_upgrade;
use serde::{Deserialize, Serialize};
use ic_stable_structures::{
    memory_manager::{MemoryManager, VirtualMemory, MemoryId},
    DefaultMemoryImpl, StableBTreeMap, Storable, StableCell,
    storable::Bound,
};
use std::borrow::Cow;


#[derive(CandidType, Serialize, Deserialize, Clone)]
struct Account {
    owner: Principal,              // principal, not Vec<u8>
    subaccount: Option<Vec<u8>>,   // blob -> Vec<u8>
}

#[derive(CandidType, Serialize, Deserialize, Clone)]
struct TransferArg {
    to: Account,
    fee: Option<Nat>,
    memo: Option<Vec<u8>>,
    from_subaccount: Option<Vec<u8>>,
    created_at_time: Option<u64>,  // nat64
    amount: Nat,
}


trait BoundedStorable: Storable {
    const IS_FIXED_SIZE: bool;
    const MAX_SIZE: u32;
}

// Fix memory type alias
type Mem = VirtualMemory<DefaultMemoryImpl>;

// Fix struct name and typo in Deserialize
#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct User {
    pub principal: Principal,  // Fixed field name
    pub handle: String,
    pub bio: String,
    pub created_at: u64,
}

// Fix struct name and typo in Deserialize
#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct Post {  // Capitalized struct name
    pub id: u64,  // Added missing id field
    pub author: Principal,
    pub text: String,  // Changed body to text for consistency
    pub created_at: u64,
    pub like_count: u32,  // Changed likes to like_count for consistency
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct TimelineItem {
    pub id: u64,
    pub author: Principal,
    pub text: String,
    pub created_at: u64,
    pub like_count: u32,
}

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Debug, CandidType, Serialize, Deserialize)]
struct U64Key(u64);

impl Storable for U64Key {
    fn to_bytes(&self) -> Cow<[u8]> { 
        Cow::Owned(self.0.to_be_bytes().to_vec()) 
    }
    
    fn from_bytes(bytes: Cow<[u8]>) -> Self {
        let mut arr = [0u8; 8]; 
        arr.copy_from_slice(&bytes); 
        Self(u64::from_be_bytes(arr))
    }
    
    fn into_bytes(self) -> Vec<u8> {
        self.0.to_be_bytes().to_vec()
    }
    
    const BOUND: Bound = Bound::Bounded {
        max_size: 8,
        is_fixed_size: true,
    };
}

impl BoundedStorable for U64Key { 
    const IS_FIXED_SIZE: bool = true; 
    const MAX_SIZE: u32 = 8; 
}

#[derive(Clone, PartialEq, Eq, PartialOrd, Ord, Debug, CandidType, Serialize, Deserialize)]
struct PKey(Principal);

impl Storable for PKey {
    fn to_bytes(&self) -> Cow<[u8]> { 
        Cow::Owned(self.0.as_slice().to_vec()) 
    }
    
    fn from_bytes(bytes: Cow<[u8]>) -> Self { 
        Self(Principal::from_slice(&bytes)) 
    }
    
    fn into_bytes(self) -> Vec<u8> {
        self.0.as_slice().to_vec()
    }
    
    const BOUND: Bound = Bound::Bounded {
        max_size: 32,
        is_fixed_size: false,
    };
}

impl BoundedStorable for PKey { 
    const IS_FIXED_SIZE: bool = false; 
    const MAX_SIZE: u32 = 32; 
}

// Add Storable implementation for User
impl Storable for User {
    fn to_bytes(&self) -> Cow<[u8]> {
        let bytes = candid::encode_one(self).expect("Failed to encode User");
        Cow::Owned(bytes)
    }
    
    fn from_bytes(bytes: Cow<[u8]>) -> Self {
        candid::decode_one(&bytes).expect("Failed to decode User")
    }
    
    fn into_bytes(self) -> Vec<u8> {
        candid::encode_one(&self).expect("Failed to encode User")
    }
    
    const BOUND: Bound = Bound::Bounded {
        max_size: 1024,
        is_fixed_size: false,
    };
}

impl BoundedStorable for User {
    const IS_FIXED_SIZE: bool = false;
    const MAX_SIZE: u32 = 1024;
}

// Add Storable implementation for Post
impl Storable for Post {
    fn to_bytes(&self) -> Cow<[u8]> {
        let bytes = candid::encode_one(self).expect("Failed to encode Post");
        Cow::Owned(bytes)
    }
    
    fn from_bytes(bytes: Cow<[u8]>) -> Self {
        candid::decode_one(&bytes).expect("Failed to decode Post")
    }
    
    fn into_bytes(self) -> Vec<u8> {
        candid::encode_one(&self).expect("Failed to encode Post")
    }
    
    const BOUND: Bound = Bound::Bounded {
        max_size: 2048,
        is_fixed_size: false,
    };
}

impl BoundedStorable for Post {
    const IS_FIXED_SIZE: bool = false;
    const MAX_SIZE: u32 = 2048;
}

// --------- Globals in stable memory ---------
thread_local! {
    static MM: std::cell::RefCell<MemoryManager<DefaultMemoryImpl>> =
        std::cell::RefCell::new(MemoryManager::init(DefaultMemoryImpl::default()));
}

thread_local! {
    static USERS: std::cell::RefCell<Option<StableBTreeMap<PKey, User, Mem>>> = 
        std::cell::RefCell::new(None);

    static POSTS: std::cell::RefCell<Option<StableBTreeMap<U64Key, Post, Mem>>> = 
        std::cell::RefCell::new(None);

    static FOLLOWS: std::cell::RefCell<Option<StableBTreeMap<(PKey, PKey), (), Mem>>> = 
        std::cell::RefCell::new(None);

    static LIKES: std::cell::RefCell<Option<StableBTreeMap<(U64Key, PKey), (), Mem>>> = 
        std::cell::RefCell::new(None);

    static POST_ID_SEQ: std::cell::RefCell<Option<StableCell<u64, Mem>>> = 
        std::cell::RefCell::new(None);

    static DAILY_ACCRUAL: std::cell::RefCell<Option<StableBTreeMap<PKey, u64, Mem>>> = 
        std::cell::RefCell::new(None);

    static TOKEN_LEDGER: std::cell::RefCell<Option<StableCell<Option<Principal>, Mem>>> = 
        std::cell::RefCell::new(None);
}
const LEDGER_ID: &str = "uzt4z-lp777-77774-qaabq-cai"; 

fn get_ledger() -> Principal {
    Principal::from_text(LEDGER_ID).expect("invalid principal")
}
#[init]
fn init(ledger_canister: Option<Principal>) {
    MM.with(|mm| {
        let mm = mm.borrow();

        USERS.with(|u| {
            *u.borrow_mut() = Some(StableBTreeMap::init(mm.get(MemoryId::new(0))));
        });
        POSTS.with(|p| {
            *p.borrow_mut() = Some(StableBTreeMap::init(mm.get(MemoryId::new(1))));
        });
        FOLLOWS.with(|f| {
            *f.borrow_mut() = Some(StableBTreeMap::init(mm.get(MemoryId::new(2))));
        });
        LIKES.with(|l| {
            *l.borrow_mut() = Some(StableBTreeMap::init(mm.get(MemoryId::new(3))));
        });
       // IMPORTANT: use StableCell::init
    

        DAILY_ACCRUAL.with(|da| {
            *da.borrow_mut() = Some(StableBTreeMap::init(mm.get(MemoryId::new(5))));
        });

POST_ID_SEQ.with(|seq| {
    *seq.borrow_mut() = Some(StableCell::new(mm.get(MemoryId::new(4)), 0u64));
});
TOKEN_LEDGER.with(|tl| {
    *tl.borrow_mut() = Some(StableCell::new(mm.get(MemoryId::new(6)), Option::<Principal>::None));
});
    });
}

// --------- Helpers ---------
fn now_nanos() -> u64 { time() }
fn caller_pk() -> PKey { PKey(ic_cdk::api::caller()) }

fn next_post_id() -> u64 {
    POST_ID_SEQ.with(|cell| {
        let mut cell_ref = cell.borrow_mut();
        let cell = cell_ref.as_mut().expect("POST_ID_SEQ not initialized");
        let v = cell.get().clone();
        let new_v = v + 1;
        cell.set(new_v);
        new_v
    })
}


#[post_upgrade]
fn post_upgrade() {
    // Re-bind to the exact same MemoryIds to load existing data
    init(None);
}
// --------- Public API ---------
#[update]
fn register_user(handle: String, bio: String) {
    let pk = caller_pk();
    let user = User { principal: pk.0, handle, bio, created_at: now_nanos() };
    USERS.with(|m| {
        let mut users = m.borrow_mut();
        let users = users.as_mut().expect("USERS not initialized");
        users.insert(pk, user);
    });
}

#[update]
fn follow(user: Principal) {
    let me = caller_pk();
    let other = PKey(user);
    if me.0 != other.0 {
        FOLLOWS.with(|f| {
            let mut follows = f.borrow_mut();
            let follows = follows.as_mut().expect("FOLLOWS not initialized");
            follows.insert((me, other), ());
        });
    }
}

#[update]
fn unfollow(user: Principal) {
    let me = caller_pk();
    let other = PKey(user);
    FOLLOWS.with(|f| {
        let mut follows = f.borrow_mut();
        let follows = follows.as_mut().expect("FOLLOWS not initialized");
        follows.remove(&(me, other));
    });
}

#[update]
fn create_post(text: String) -> u64 {
    assert!(text.len() <= 280, "text too long");
    let id = next_post_id();
    let post = Post { 
        id, 
        author: caller_pk().0, 
        text, 
        created_at: now_nanos(), 
        like_count: 0 
    };
    POSTS.with(|p| {
        let mut posts = p.borrow_mut();
        let posts = posts.as_mut().expect("POSTS not initialized");
        posts.insert(U64Key(id), post);
    });
    
    // accrue small daily reward for posting (cap logic left as TODO)
    DAILY_ACCRUAL.with(|a| {
        let mut accrual = a.borrow_mut();
        let accrual = accrual.as_mut().expect("DAILY_ACCRUAL not initialized");
        let me = caller_pk();
        let old = accrual.get(&me).unwrap_or(0);
        accrual.insert(me, old.saturating_add(1000)); // 1000 micro-tokens
    });
    id
}

#[update]
fn like(post_id: u64) {
    let key = (U64Key(post_id), caller_pk());
    let inserted = LIKES.with(|l| {
        let mut likes = l.borrow_mut();
        let likes = likes.as_mut().expect("LIKES not initialized");
        likes.insert(key, ()).is_none()
    });
    
    if inserted {
        POSTS.with(|p| {
            let mut posts = p.borrow_mut();
            let posts = posts.as_mut().expect("POSTS not initialized");
            if let Some(mut post) = posts.get(&U64Key(post_id)) {
                post.like_count = post.like_count.saturating_add(1);
                posts.insert(U64Key(post_id), post);
            }
        });
        
        // accrue a smaller daily reward for author (capped later)
        if let Some(author) = POSTS.with(|p| {
            let posts = p.borrow();
            let posts = posts.as_ref().expect("POSTS not initialized");
            posts.get(&U64Key(post_id)).map(|po| po.author)
        }) {
            DAILY_ACCRUAL.with(|a| {
                let mut accrual = a.borrow_mut();
                let accrual = accrual.as_mut().expect("DAILY_ACCRUAL not initialized");
                let k = PKey(author);
                let old = accrual.get(&k).unwrap_or(0);
                accrual.insert(k, old.saturating_add(200)); // per like
            });
        }
    }
}

#[query]
fn get_profile(user: Principal) -> Option<User> {
    USERS.with(|u| {
        let users = u.borrow();
        let users = users.as_ref().expect("USERS not initialized");
        users.get(&PKey(user))
    })
}

#[query]
fn get_post(post_id: u64) -> Option<Post> {
    POSTS.with(|p| {
        let posts = p.borrow();
        let posts = posts.as_ref().expect("POSTS not initialized");
        posts.get(&U64Key(post_id))
    })
}

// naive timeline: scan followees' posts (optimize later or preindex)
#[query]
fn get_timeline(cursor: Option<u64>, limit: u32) -> Vec<TimelineItem> {
    let me = caller_pk();
    // collect followees
    let followees: Vec<PKey> = FOLLOWS.with(|f| {
        let follows = f.borrow();
        let follows = follows.as_ref().expect("FOLLOWS not initialized");
        follows.range((me.clone(), PKey(Principal::anonymous()))..)
         .take_while(|entry| {
             let ((from, _), _) = (entry.key(), entry.value());
             from == &me
         })
         .map(|entry| {
             let ((_, to), _) = (entry.key(), entry.value());
             to.clone()
         })
         .collect()
    });
    
    let mut out = Vec::new();
    POSTS.with(|p| {
        let posts = p.borrow();
        let posts = posts.as_ref().expect("POSTS not initialized");
        for entry in posts.iter().rev() { // reverse by key ~ id ascending; better: store index by time
            let (_key, post) = (entry.key(), entry.value());
            if let Some(cur) = cursor { if post.id >= cur { continue; } }
            if followees.iter().any(|f| f.0 == post.author) || post.author == me.0 {
                out.push(TimelineItem {
                    id: post.id, 
                    author: post.author, 
                    text: post.text.clone(),
                    created_at: post.created_at, 
                    like_count: post.like_count
                });
                if out.len() as u32 >= limit { break; }
            }
        }
    });
    out
}
// add to backend
#[query]
fn get_pending_rewards() -> u64 {
    let me = PKey(ic_cdk::api::caller());
    DAILY_ACCRUAL.with(|a| {
        let accrual = a.borrow();
        let accrual = accrual.as_ref().expect("DAILY_ACCRUAL not initialized");
        accrual.get(&me).unwrap_or(0)
    })
}
#[query]
fn get_followers(user: Principal) -> Vec<Principal> {
    let target = PKey(user);
    FOLLOWS.with(|f| {
        let follows = f.borrow();
        let follows = follows.as_ref().expect("FOLLOWS not initialized");
        follows
            .iter()
            .filter_map(|entry| {
                let ((follower, followee), _) = (entry.key(), entry.value());
                if *followee == target { Some(follower.0) } else { None }
            })
            .collect()
    })
}

#[query]
fn get_following(user: Principal) -> Vec<Principal> {
    let me = PKey(user);
    FOLLOWS.with(|f| {
        let follows = f.borrow();
        let follows = follows.as_ref().expect("FOLLOWS not initialized");
        follows
            .iter()
            .filter_map(|entry| {
                let ((follower, followee), _) = (entry.key(), entry.value());
                if *follower == me { Some(followee.0) } else { None }
            })
            .collect()
    })
}

// ---- Reward claim: calls ICRC-1 ledger ----
#[update]
async fn claim_rewards() -> Result<Nat, String> {
    let me = caller_pk();

    let amount_units: u64 = DAILY_ACCRUAL.with(|a| {
        let accrual = a.borrow();
        let accrual = accrual.as_ref().expect("DAILY_ACCRUAL not initialized");
        accrual.get(&me).unwrap_or(0)
    });

    if amount_units == 0 {
        return Err("Nothing to claim".into());
    }

   let transfer_arg = TransferArg {
    to: Account {
        owner: me.0,               // <-- principal
        subaccount: None,          // or Some(32-byte vec) if needed
    },
    amount: Nat::from(amount_units),
    fee: None,                     // or Some(fee) if you want to set it explicitly
    memo: None,
    from_subaccount: None,         // set a 32-byte subaccount if paying from treasury subaccount
    created_at_time: None,         // or Some(ic_cdk::api::time()) if your ledger wants timestamp
};


    let ledger = get_ledger();
let (res,): (Result<Nat, (i32, String)>,) =
    ic_cdk::call(ledger, "icrc1_transfer", (transfer_arg,))
        .await
        .map_err(|e| format!("Ledger call failed: {:?}", e))?;


    match res {
        Ok(block_idx) => {
            // zero the accrual on success
            DAILY_ACCRUAL.with(|a| {
                let mut accrual = a.borrow_mut();
                let accrual = accrual.as_mut().expect("DAILY_ACCRUAL not initialized");
                accrual.insert(me, 0);
            });
            Ok(block_idx)
        }
        Err((_code, msg)) => Err(format!("Transfer error: {}", msg)),
    }
}

// Export Candid interface
ic_cdk::export_candid!(); 