// Supabase 로그인을 한 곳에서 처리한다
const SUPABASE_URL = "https://fnedrcgaijndfrhrmnaq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ccEyWILdmMMUSLjTq0IiKA_E73XYdLj";

// window.supabase는 HTML에서 불러온 supabase-js 라이브러리다
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// Supabase의 영어 에러 중 자주 나오는 것을 사용자용 문장으로 바꾼다
function authErrorMessage(error) {
  const message = (error && error.message) || "";
  if (/invalid login credentials/i.test(message)) return "Wrong email or password.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email first. Check your inbox.";
  if (/already registered/i.test(message)) return "This email is already registered. Please log in.";
  if (/password/i.test(message)) return "Please use a password with at least 8 characters.";
  if (/fetch|network/i.test(message)) return "Could not reach the server. Please try again.";
  return message || "Something went wrong. Please try again.";
}

// 로그인 상태면 서버에 보낼 토큰을, 아니면 null을 돌려준다
async function getAccessToken() {
  const { data } = await supabaseClient.auth.getSession();
  return data.session ? data.session.access_token : null;
}

// 로그인한 사용자 정보(이메일, 가입할 때 넣은 이름). 로그인 안 했으면 null
async function getCurrentUser() {
  const { data } = await supabaseClient.auth.getSession();
  if (!data.session) return null;
  const user = data.session.user;
  return {
    email: user.email,
    name: (user.user_metadata && user.user_metadata.name) || "",
  };
}

// 가입한다. 이메일 인증이 켜져 있으면 바로 로그인되지 않아서 needsConfirmation이 true다
async function signUp(name, email, password) {
  const { data, error } = await supabaseClient.auth.signUp({
    email: email,
    password: password,
    options: { data: { name: name } },
  });
  if (error) throw new Error(authErrorMessage(error));
  // 이미 가입된 이메일이면 Supabase가 에러 대신 빈 identities를 돌려줄 때가 있다
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    throw new Error("This email is already registered. Please log in.");
  }
  return { needsConfirmation: !data.session };
}

async function logIn(email, password) {
  const { error } = await supabaseClient.auth.signInWithPassword({
    email: email,
    password: password,
  });
  if (error) throw new Error(authErrorMessage(error));
}

// 로그아웃하고 실패하면 에러를 던져서 부른 쪽이 안내할 수 있게 한다
async function logOut() {
  const { error } = await supabaseClient.auth.signOut();
  if (error) throw new Error(authErrorMessage(error));
}