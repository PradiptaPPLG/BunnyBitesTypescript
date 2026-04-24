import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {db} from '../../firebase';
import {COLORS, SIZES} from '../../theme';

interface FeedbackItem {
  id: string;
  nama: string;
  no_meja: string;
  pesanan: string;
  deskripsi: string;
  rating: number;
  tanggal: any;
  status: 'baru' | 'dibaca';
}

const FeedbackScreen = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = db
      .collection('feedback')
      .orderBy('tanggal', 'desc')
      .onSnapshot(
        (snapshot: any) => {
          const list: FeedbackItem[] = [];
          snapshot.forEach((doc: any) => {
            list.push({id: doc.id, ...doc.data()} as FeedbackItem);
          });
          setFeedbacks(list);
          setLoading(false);
        },
        (error: any) => {
          console.error(error);
          setLoading(false);
        },
      );

    return () => unsubscribe();
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await db.collection('feedback').doc(id).update({status: 'dibaca'});
    } catch (e) {
      Alert.alert('Error', 'Gagal update status feedback');
    }
  };

  const renderItem = ({item}: {item: FeedbackItem}) => {
    return (
      <View style={[styles.card, item.status === 'baru' && styles.cardBaru]}>
        <View style={styles.headerRow}>
          <Text style={styles.name}>{item.nama} {item.no_meja !== '-' ? `| Meja: ${item.no_meja}` : ''}</Text>
          <Text style={styles.date}>
            {item.tanggal ? new Date(item.tanggal.seconds * 1000).toLocaleDateString('id-ID') : '-'}
          </Text>
        </View>

        <Text style={styles.rating}>{'⭐'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}</Text>
        
        {item.pesanan !== '-' && (
          <Text style={styles.pesanan}>Pesanan Terkait: <Text style={styles.pesananBold}>{item.pesanan}</Text></Text>
        )}

        <Text style={styles.desc}>{item.deskripsi}</Text>

        {item.status === 'baru' && (
          <TouchableOpacity style={styles.btnRead} onPress={() => markAsRead(item.id)}>
            <Text style={styles.btnReadText}>✓ Tandai Dibaca</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4361EE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {feedbacks.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Belum ada masukan dari pelanggan.</Text>
        </View>
      ) : (
        <FlatList
          data={feedbacks}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.textMedium,
  },
  listContent: {
    padding: 15,
  },
  card: {
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: SIZES.borderRadius,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    elevation: 2,
  },
  cardBaru: {
    borderColor: '#4361EE',
    borderWidth: 2,
    backgroundColor: '#F0F4FF',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  date: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  rating: {
    fontSize: 14,
    marginBottom: 8,
    color: '#FFD700',
  },
  pesanan: {
    fontSize: 13,
    color: COLORS.textMedium,
    marginBottom: 5,
  },
  pesananBold: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  desc: {
    fontSize: 14,
    color: COLORS.textDark,
    lineHeight: 20,
    marginTop: 5,
  },
  btnRead: {
    marginTop: 15,
    alignSelf: 'flex-start',
    backgroundColor: '#4361EE',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: SIZES.borderRadiusSmall,
  },
  btnReadText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
});

export default FeedbackScreen;
