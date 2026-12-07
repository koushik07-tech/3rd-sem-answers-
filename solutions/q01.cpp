#include <bits/stdc++.h>
using namespace std;
int main(){ string s; cin>>s; int c=0;
  for(size_t i=0;i+2<s.size();i++) if(s[i]!=s[i+1]&&s[i+1]!=s[i+2]&&s[i]!=s[i+2]) c++;
  cout<<c<<endl; }
