#include <bits/stdc++.h>
using namespace std;
int main(){ int n; cin>>n; vector<int> a(n); for(auto&x:a)cin>>x; long long k; cin>>k;
  unordered_map<long long,long long> cnt; cnt[0]=1; long long pre=0, ans=0;
  for(int x:a){ pre+=x; auto it=cnt.find(pre-k); if(it!=cnt.end()) ans+=it->second; cnt[pre]++; }
  cout<<ans<<endl; }
