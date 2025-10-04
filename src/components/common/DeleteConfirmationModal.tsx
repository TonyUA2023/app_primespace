import React from 'react';
import { StyleSheet } from 'react-native';
import { Button, Card, Modal, Portal, Text } from 'react-native-paper';
import { BorderRadius, Colors, Spacing } from '../../constants';

interface Props {
  visible: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  isLoading?: boolean;
}

export const DeleteConfirmationModal = ({
  visible,
  onDismiss,
  onConfirm,
  title,
  message,
  isLoading = false,
}: Props) => {
  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={styles.container}>
        <Card style={styles.card}>
          <Card.Title
            title={title}
            titleStyle={styles.title}
            right={(props) => (
              <Button icon="close" onPress={onDismiss} compact style={{ marginRight: Spacing.sm }} />
            )}
          />
          <Card.Content>
            <Text style={styles.message}>{message}</Text>
          </Card.Content>
          <Card.Actions style={styles.actions}>
            <Button
              mode="outlined"
              onPress={onDismiss}
              style={styles.button}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              mode="contained"
              buttonColor={Colors.cancelled}
              onPress={onConfirm}
              style={styles.button}
              loading={isLoading}
              disabled={isLoading}
            >
              Delete
            </Button>
          </Card.Actions>
        </Card>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
  },
  card: {
    borderRadius: BorderRadius.lg,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  message: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  actions: {
    padding: Spacing.md,
    justifyContent: 'flex-end',
  },
  button: {
    marginLeft: Spacing.md,
    minWidth: 100,
  },
});
