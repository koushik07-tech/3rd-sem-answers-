#include <bits/stdc++.h>
using namespace std;
int main(){ string s,r; cin>>s; for(char c:s){ if(!r.empty()&&r.back()==c) r.pop_back(); else r.push_back(c); }
  cout<<r<<endl; }
