#include <bits/stdc++.h>
using namespace std;
int main(){ int T; cin>>T; while(T--){ string s; cin>>s; int bal=0; bool ok=true;
  for(char c:s){ bal+= (c=='(')?1:-1; if(bal<0){ok=false;break;} }
  cout<<((ok&&bal==0)?1:0)<<"\n"; } }
