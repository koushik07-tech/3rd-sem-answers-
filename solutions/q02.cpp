#include <bits/stdc++.h>
using namespace std;
int main(){ string s; cin>>s; int f[26]={0};
  for(char c:s) f[c-'a']++;
  for(int i=0;i<(int)s.size();i++) if(f[s[i]-'a']==1){ cout<<i<<endl; return 0; }
  cout<<-1<<endl; }
