import { Client } from '@elastic/elasticsearch';

const elasticClient = new Client({
  node: 'http://localhost:9200',
});

elasticClient.ping({}).then((res) => {
  console.log('Elasticsearch is running', res);
});

export default elasticClient;
