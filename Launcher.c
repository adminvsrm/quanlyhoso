// Windows x64 portable launcher. No registry changes, services or network requests.
typedef unsigned short W;
typedef unsigned int D;
extern D GetModuleFileNameW(void*,W*,D);
extern D GetEnvironmentVariableW(const W*,W*,D);
extern D GetFileAttributesW(const W*);
extern long long ShellExecuteW(void*,const W*,const W*,const W*,const W*,int);
extern int MessageBoxW(void*,const W*,const W*,D);
extern void ExitProcess(D);
static W path[32768],browser[32768],args[34000];
static int append(W *out,int n,const W *s){
 while(*s)out[n++]=*s++;
 out[n]=0;return n;
}
static int tryApp(const W* env,const W* exe){
 D n=GetEnvironmentVariableW(env,browser,32768);
 if(!n||n>32000)return 0;
 append(browser,n,exe);
 return GetFileAttributesW(browser)!=0xffffffffu&&ShellExecuteW(0,L"open",browser,args,0,1)>32;
}
void start(void){
 D n=GetModuleFileNameW(0,path,32768);
 if(!n||n>30000)goto error;
 while(n&&path[n-1]!='\\')n--;
 if(!n)goto error;
 append(path,n,L"HoSo.html");
 if(GetFileAttributesW(path)==0xffffffffu)goto error;
 int j=append(args,0,L"--app=\"file:///");
 for(int i=0;path[i];i++){
 W c=path[i];
 if(c=='#')j=append(args,j,L"%23");
 else if(c=='%')j=append(args,j,L"%25");
 else args[j++]=c=='\\'?'/':c;
 if(j>32000)goto error;
 }
 append(args,j,L"\"");
 if(tryApp(L"ProgramFiles(x86)",L"\\Microsoft\\Edge\\Application\\msedge.exe")||
 tryApp(L"ProgramFiles",L"\\Microsoft\\Edge\\Application\\msedge.exe")||
 tryApp(L"ProgramFiles",L"\\Google\\Chrome\\Application\\chrome.exe"))ExitProcess(0);
error:
 MessageBoxW(0,L"Please open HoSo.html in Microsoft Edge or Chrome.",L"Ho So CTD CTCT",48);
 ExitProcess(1);
}
